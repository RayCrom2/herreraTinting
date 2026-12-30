"use server";
import { FormState } from "../../lib/quote";
import { supabase } from "../../lib/supabase/admin";
import { sendEmail } from "../email";
import { randomInt } from "node:crypto";
import { hashToken } from "../../lib/quoteLinks";
import { verifyTurnstile } from "../../lib/turnstile";
import { parsePhone } from "../../lib/validation";
import { CONTACT } from "@/app/(site)/site";

interface errorChecks {
    message: string,
    maxLength?: number,
    min?: number,
    max?: number,
}

const requiredFields: Record<string, errorChecks> = {
  firstName: {message: "Please enter your first name.", maxLength: 50},
  lastName: {message: "Please enter your last name.", maxLength: 100},
  email: {message: "Please enter your email address.", maxLength: 254},
  phone: {message: "Please enter your phone number.", maxLength: 25},
  vehicleType: {message: "Please select an option that best describes your vehicle type."},
  vehicleYear: {message: "Please enter your vehicle's year.", maxLength: 5, min: 1800, max: 2100},
  vehicleMake: {message: "Please enter your vehicle's make.", maxLength: 50},
  vehicleModel: {message: "Please enter your vehicle's model.", maxLength: 50},
  film: {message: "Please choose a film type."},
  terms: {message: "Please agree to the terms to continue."},
};

export async function requestQuote(_prevState: FormState, formData: FormData): Promise<FormState> {
  const values: Record<string, string | string[]> = {};
  const errors: Record<string, string> = {};

  for (const [key, value] of formData.entries()) {
    if (key === "windows" || key === "removalWindows" || key === "oldTintCondition" || key === "cf-turnstile-response" || key.startsWith("$ACTION")) continue;
    values[key] = String(value).trim();
  }
  // Checkboxes send one "windows" entry per checked box, so collect them all.
  values.windows = formData.getAll("windows").map(String);
  values.removalWindows = formData.getAll("removalWindows").map(String);
  values.oldTintCondition = formData.getAll("oldTintCondition").map(String);

  const removalRequest = values.removalWindows.length > 0 ? "yes" : values.removalNotSure ? "not-sure" : "no";
  const vehicleType = values.vehicleType === "other" ? null : values.vehicleType;
  const film = values.film === "removal-only" ? null : values.film;

  if (values.film === "removal-only") {
    if (values.removalWindows.length === 0) {
      errors["removalWindows"] = "Please choose which windows need old tint removed.";
    }
    if (values.windows.length > 0) {
      errors["windows"] = "You chose Removal Only, so leave these blank or pick a film.";
    }
  } else if (values.film && values.windows.length === 0) {
    errors["windows"] = "Please choose which windows need tint.";
  }

  if (removalRequest === "yes"){
    if (values.oldTintCondition.length === 0){
      errors["oldTintCondition"] = "Please select the condition of the old tint you need removed.";
    }
    else if (values.oldTintCondition.includes("other")){
      if (!values.comment){
        errors["comment"] = "You selected other for 'Old Tint Condition', please elaborate."
      }
      if (values.oldTintCondition.includes("fine") && values.oldTintCondition.length > 1){
        errors["oldTintCondition"] = "'Fine' can't be combined with other conditions. Uncheck it, or uncheck the others.";
      }
    }
  }


  
  for (const [field, dict] of Object.entries(requiredFields)) {
    const value = values[field];
    if (!value?.length){
        errors[field] = dict["message"];
    }
    else if (dict["maxLength"] && (value.length > dict["maxLength"])){
        errors[field] = `Your entry was too long, please keep it to ${dict["maxLength"]} characters or fewer.`
    }
    else if (dict["min"] !== undefined && dict["max"] !== undefined){
        const num = Number(value);
        if (!Number.isInteger(num) || num < dict["min"] || num > dict["max"]){
            errors[field] = `Please enter a number between ${dict["min"]} and ${dict["max"]}.`
        }
    }
  }

  if (values["comment"] && values["comment"].length > 500){
    errors["comment"] = "Please limit your response to 500 characters."
  }

  // Lowercase so "Ray@Gmail.com" and "ray@gmail.com" are stored the same (already trimmed above).
  // Same loose shape as the check in schema.sql: something@something.something, no spaces.
  const email = String(values.email ?? "").toLowerCase();
  if (!errors.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.email = "Please enter a valid email address, like name@example.com.";
  }

  const phone = parsePhone(String(values.phone ?? ""));
  if (!errors.phone && !phone) {
    errors.phone = "Please enter a valid 10-digit US phone number, like 707-555-0123.";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors, values };
  }

  // Checked after the fields so a typo doesn't spend the single-use token.
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response"), "quote"))) {
    return {
      success: false,
      errors: { form: `Please complete the security check and try again. If it keeps happening, call us at ${CONTACT.phoneDisplay}.` },
      values,
    };
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");

    // Keys must match the SQL parameter names exactly; extra form keys never reach the database.
  const { data: requestId, error } = await supabase.rpc("submit_quote_request", {
    p_first_name: values.firstName,
    p_last_name: values.lastName,
    p_email: email,
    p_vehicle_type: vehicleType,
    p_vehicle_year: Number(values.vehicleYear),
    p_vehicle_make: values.vehicleMake,
    p_vehicle_model: values.vehicleModel,
    p_source: "website",
    p_film: film,
    p_windows: values.windows,
    p_removal_request: removalRequest,
    p_removal_windows: values.removalWindows,
    p_old_tint_condition: removalRequest === "yes" ? values.oldTintCondition : null,
    p_code_hash: hashToken(code),
    p_comment: values.comment || null,
    p_phone: phone,
  });

  if (error) {
    console.error("Failed to save quote request:", error);
    return { success: false, errors: { form: "Something went wrong, please try again." }, values};
  }
  const recipientName = String(values.firstName);
  const sent = await sendEmail({ recipient: email, recipientName, keyType: "verify", code, });

  // The request is already saved, so this is still success: sending the form again would
  // create a second request. The customer gets the code by resending it instead.
  if (!sent) {
    // No code went out, so move last_sent_at back past resendCode's 60s wait: the customer can
    // resend right away. codes_sent stays 1 (schema.sql requires >= 1), leaving 4 resends.
    const { error: rewindError } = await supabase
      .from("email_verification")
      .update({ last_sent_at: new Date(Date.now() - 60 * 1000).toISOString() })
      .eq("request_id", requestId);
    // Only logged: the request is saved either way, and resendCode tells them how long to wait.
    if (rewindError) console.error("Failed to allow an immediate resend:", rewindError);

    return {
      success: true,
      errors: { email_verification: "We saved your request, but couldn't send your verification code. Please resend the email." },
      values: { email },
      requestId,
    };
  }

  // Only the email comes back: the code step shows where the code went, so a typo is easy to spot.
  return { success: true, errors: {}, values: { email }, requestId };
}