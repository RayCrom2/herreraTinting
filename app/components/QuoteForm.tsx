"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  initialState,
  initialVerifyState,
  initialResendState,
  ResendState,
  vehicleTypes,
  oldTintConditions,
  sectionOnlyFilm,
  filmLabels,
  VerifyState,
} from "../lib/quote";
import { requestQuote } from "../actions/user/requestQuote";
import { verifyEmail } from "../actions/user/verifyEmail";
import { resendCode } from "../actions/user/resendCode";
import Turnstile, { TurnstileStatus } from "./Turnstile";
import { CONTACT } from "@/app/(site)/site";

const filmOptions = [
  {
    value: "c2-carbon",
    label: "C2 Carbon",
    description: "Best value · great heat & UV rejection",
  },
  {
    value: "pronano-ceramic",
    label: "ProNano Ceramic",
    description: "Highest heat rejection",
  },
  {
    value: "both",
    label: "Quote for Both",
    description: "Compare prices side by side",
  },
];

// Car diagram segments, viewed from above with the front of the car on the right.
type Segment =
  | "back"
  | "rearSides"
  | "frontSides"
  | "windshield"
  | "strip"
  | "sunroof";

const windowOptions: {
  value: string;
  label: string;
  description: string;
  tinted: Segment[] | null;
}[] = [
  {
    value: "windshield",
    label: "Full Front Windshield",
    description: "Entire windshield",
    tinted: ["windshield"],
  },
  {
    value: "sunstrip",
    label: "Sunstrip",
    description: "Top strip of windshield",
    tinted: ["strip"],
  },
  {
    value: "front-sides",
    label: "Front Driver & Passenger",
    description: "Front door windows",
    tinted: ["frontSides"],
  },
  {
    value: "rear-sides",
    label: "Rear Passenger Side Windows",
    description: "Rear door + quarter windows",
    tinted: ["rearSides"],
  },
  {
    value: "rear-windshield",
    label: "Rear Windshield",
    description: "Back glass",
    tinted: ["back"],
  },
  {
    value: "sunroof",
    label: "Sunroof",
    description: "Sunroof or moonroof glass",
    tinted: ["sunroof"],
  },
];

function CarDiagram({ tinted }: { tinted: Segment[] | null }) {
  const fill = (segment: Segment) =>
    tinted?.includes(segment) ? "fill-brand" : "fill-[#3f3f46]";

  return (
    <svg
      viewBox="0 0 100 32"
      className="mb-1.5 h-9 w-full max-w-28"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="98"
        height="30"
        rx="12"
        className="fill-none stroke-[#8e8e93]"
        strokeWidth="1"
      />
      {tinted === null ? (
        <text
          x="50"
          y="20"
          textAnchor="middle"
          className="fill-muted text-[11px]"
        >
          ?
        </text>
      ) : (
        <>
          <rect
            x="14"
            y="8"
            width="6"
            height="16"
            rx="1.5"
            className={fill("back")}
          />
          <rect
            x="26"
            y="5"
            width="20"
            height="5"
            rx="1.5"
            className={fill("rearSides")}
          />
          <rect
            x="26"
            y="22"
            width="20"
            height="5"
            rx="1.5"
            className={fill("rearSides")}
          />
          <rect
            x="50"
            y="5"
            width="20"
            height="5"
            rx="1.5"
            className={fill("frontSides")}
          />
          <rect
            x="50"
            y="22"
            width="20"
            height="5"
            rx="1.5"
            className={fill("frontSides")}
          />
          <rect
            x="76"
            y="7"
            width="7"
            height="18"
            rx="1.5"
            className={fill("windshield")}
          />
          <rect
            x="44"
            y="12"
            width="14"
            height="8"
            rx="1.5"
            className={fill("sunroof")}
          />
          {tinted.includes("strip") && (
            <rect x="76" y="7" width="2" height="18" className="fill-brand" />
          )}
        </>
      )}
    </svg>
  );
}

// One card per window area. Used for both "needs tint" and "needs removal".
// showFilmNotes marks windows that only come in one film (tint picker only; removal has no film).
function WindowPicker({
  name,
  selected,
  showFilmNotes = false,
}: {
  name: string;
  selected?: string | string[];
  showFilmNotes?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {windowOptions.map((option) => (
        <label key={option.value} className={optionCardClass}>
          <input
            type="checkbox"
            name={name}
            value={option.value}
            defaultChecked={
              Array.isArray(selected) && selected.includes(option.value)
            }
            className="sr-only"
          />
          <CarDiagram tinted={option.tinted} />
          <span className={optionTitleClass}>{option.label}</span>
          <span className={optionTextClass}>{option.description}</span>
          {showFilmNotes && sectionOnlyFilm[option.value] && (
            <span className=" rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-400">
              {filmLabels[sectionOnlyFilm[option.value]]}
            </span>
          )}
        </label>
      ))}
    </div>
  );
}

// A dropdown of checkboxes. Each checked box sends one "oldTintCondition" entry,
// which requestQuote collects with getAll. No `required`: it can't mean "at least
// one" for checkboxes, so the server checks that.
function ConditionPicker({ selected }: { selected?: string | string[] }) {
  const [checked, setChecked] = useState<string[]>(
    Array.isArray(selected) ? selected : [],
  );
  const summary = oldTintConditions
    .filter((c) => checked.includes(c.value))
    .map((c) => c.label)
    .join(", ");

  return (
    <details className="group/cond relative">
      <summary
        className={`${inputClass} relative cursor-pointer list-none truncate pr-10 [&::-webkit-details-marker]:hidden`}
      >
        {summary || (
          <span className="text-muted/70">Select all that apply</span>
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted transition-transform group-open/cond:rotate-180"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <div className="absolute z-10 mt-2 w-full rounded-xl border-[1.5px] border-line bg-card p-2 shadow-[0_12px_30px_rgb(0_0_0/0.5)]">
        {oldTintConditions.map((c) => (
          <label
            key={c.value}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-fg hover:bg-page-2"
          >
            <input
              type="checkbox"
              name="oldTintCondition"
              value={c.value}
              // defaultChecked, not checked: React resets the form after a failed submit,
              // and a reset restores defaultChecked (the submitted values) on each box.
              defaultChecked={
                Array.isArray(selected) && selected.includes(c.value)
              }
              onChange={(e) =>
                setChecked((prev) =>
                  e.target.checked
                    ? [...prev, c.value]
                    : prev.filter((v) => v !== c.value),
                )
              }
              className={checkboxClass}
            />
            <span className="text-[15px]">{c.label}</span>
          </label>
        ))}
      </div>
    </details>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-[13px] text-[#fca5a5]">{message}</p>;
}

// Styling follows the marketing site's form (styles.css "form"), using the site palette
// from globals.css: bg-card fields, 1.5px border-line, red (brand) on focus and selection.
// 17px input text also stops iPhones from zooming in when a field is tapped.
const labelClass = "mb-[7px] block text-[14px] font-semibold text-fg";
const requiredMark = "text-brand-hi";
const hintClass = "text-[13px] font-normal text-muted";
const inputClass =
  "w-full appearance-none rounded-xl border-[1.5px] border-line bg-card px-3.5 py-3.5 text-[17px] text-fg transition-colors placeholder:text-muted/70 focus:border-brand focus:bg-black focus:outline-none";
// A selectable card (film, window area). Selected: red border + ring on black.
// `relative` matters: the hidden (sr-only) input inside is position:absolute, so without it
// the input is placed against the whole sheet, and clicking the card focuses an input far
// from the card, making the sheet jump-scroll to it. Keep it on any card that wraps sr-only.
const optionCardClass =
  "relative flex h-full cursor-pointer flex-col gap-0.5 rounded-[14px] border-[1.5px] border-line bg-card p-3 transition-colors hover:border-white/25 has-[:checked]:border-brand has-[:checked]:bg-black has-[:checked]:shadow-[0_0_0_1px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand";
const optionTitleClass = "text-[14px] leading-[1.25] font-semibold";
const optionTextClass = "text-[12px] leading-[1.3] text-muted";
const checkboxClass = "size-5 shrink-0 accent-brand";

const CODE_LENGTH = 6;

// Six one-digit boxes that act as one field: typing moves to the next box, Backspace on an
// empty box moves back, and a pasted or autofilled code spreads across all of them.
// The digits are posted together as one hidden "code" field.
function CodeBoxes() {
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  // Write digits into the boxes from `start` on, then focus the box after the last one written.
  function fillFrom(start: number, text: string) {
    const incoming = text
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH - start)
      .split("");
    if (incoming.length === 0) return;
    setDigits((prev) => {
      const next = [...prev];
      incoming.forEach((d, i) => (next[start + i] = d));
      return next;
    });
    boxes.current[Math.min(start + incoming.length, CODE_LENGTH - 1)]?.focus();
  }

  function handleChange(i: number, value: string) {
    if (value === "") {
      // Cleared by Backspace/Delete: empty this box and stay on it.
      setDigits((prev) => prev.map((d, j) => (j === i ? "" : d)));
      return;
    }
    // One character is a keypress. More is a paste or the phone's code autofill; a whole
    // code starts at the first box even if it landed in another one.
    const isWholeCode = value.replace(/\D/g, "").length >= CODE_LENGTH;
    fillFrom(isWholeCode ? 0 : i, value);
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && digits[i] === "" && i > 0) {
      // Already empty: step back and clear the previous box, so holding Backspace walks left.
      e.preventDefault();
      setDigits((prev) => prev.map((d, j) => (j === i - 1 ? "" : d)));
      boxes.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      boxes.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < CODE_LENGTH - 1) {
      e.preventDefault();
      boxes.current[i + 1]?.focus();
    }
  }

  return (
    <>
      <input type="hidden" name="code" value={digits.join("")} />
      <div
        role="group"
        aria-labelledby="code-label"
        className="grid grid-cols-6 gap-2"
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            type="text"
            inputMode="numeric" // number keypad on phones, without type="number"'s spinners
            // Only the first box offers the code from the email (iOS/Android); handleChange spreads it.
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1} of ${CODE_LENGTH}`}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            // Select on focus, so typing into a filled box replaces its digit instead of adding one.
            onFocus={(e) => e.target.select()}
            className={`${inputClass} px-0 text-center text-[22px] font-semibold`}
          />
        ))}
      </div>
    </>
  );
}

// The code step, shown inside the green box once the request is saved and the code emailed.
function VerifyCode({
  requestId,
  setIsVerified,
}: {
  requestId: string;
  setIsVerified: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  async function verifyAndHideText(
    _prevState: VerifyState,
    formData: FormData,
  ): Promise<VerifyState> {
    const result = await verifyEmail(_prevState, formData);
    if (result.status === "verified") setIsVerified(true);
    return result;
  }
  const [state, formAction, isPending] = useActionState(
    verifyAndHideText,
    initialVerifyState,
  );

  if (state.status === "verified") {
    return (
      <p className="text-[15px] font-semibold">
        Email confirmed. We&apos;ll be in touch with your quote soon.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      className="mx-auto mt-4 max-w-xs text-left"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <p id="code-label" className={labelClass}>
        6-digit code
      </p>
      <CodeBoxes />
      <button
        type="submit"
        disabled={isPending}
        className="mt-3 min-h-[50px] w-full cursor-pointer rounded-full bg-brand px-6 text-[17px] text-white transition-colors hover:bg-brand-dk disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Checking..." : "Verify"}
      </button>
      {state.status === "error" && <FieldError message={state.message} />}
    </form>
  );
}

// The "Resend code" button under the code step. Its own form, since forms can't nest.
// The countdown only shows the wait; resendCode on the server decides when a send is allowed.
function ResendCode({
  requestId,
  initialSeconds,
}: {
  requestId: string;
  initialSeconds: number; // 60 right after a code was sent, 0 if the first send failed
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  // Every answer from the server restarts the countdown from its secondsLeft.
  async function resendAndRestartCountdown(
    _prevState: ResendState,
    formData: FormData,
  ): Promise<ResendState> {
    const result = await resendCode(_prevState, formData);
    setSecondsLeft(result.secondsLeft);
    return result;
  }
  const [state, formAction, isPending] = useActionState(
    resendAndRestartCountdown,
    initialResendState,
  );

  // One tick per second: each change of secondsLeft sets the next timeout, until it hits 0.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timeout = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timeout); // stops a stale tick if secondsLeft is reset meanwhile
  }, [secondsLeft]);

  return (
    <form
      action={formAction}
      noValidate
      className="mx-auto mt-3 max-w-xs text-center"
    >
      <input type="hidden" name="requestId" value={requestId} />
      {secondsLeft > 0 && (
        <p className="text-[14px]">
          You can request a new code in {secondsLeft}s.
        </p>
      )}
      <button
        type="submit"
        disabled={isPending || secondsLeft > 0}
        className="mt-1 cursor-pointer text-[15px] font-semibold underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
      >
        {isPending ? "Sending..." : "Resend code"}
      </button>
      {state.status === "sent" && (
        <p className="mt-1 text-[14px]">{state.message}</p>
      )}
      {state.status === "error" && <FieldError message={state.message} />}
    </form>
  );
}

export default function QuoteForm() {
  const [state, formAction, isPending] = useActionState(
    requestQuote,
    initialState,
  );
  const { errors, values } = state;
  const [isVerified, setIsVerified] = useState(false);
  const [botCheck, setBotCheck] = useState<TurnstileStatus>("pending");

  if (state.success) {
    return (
      // The site's green success message (styles.css .form-msg).
      <div className="rounded-xl border border-[rgb(34_197_94/0.35)] bg-[rgb(34_197_94/0.12)] p-6 text-center text-[#86efac]">
        {/* errors.email_verification is set by requestQuote when the code email didn't go out,
            so the customer resends it (enabled right away) before there's a code to enter. */}
        {!isVerified &&
          (errors.email_verification ? (
            <>
              <p className="text-[19px] font-semibold">
                Your quote request was saved.
              </p>
              <FieldError message={errors.email_verification} />
            </>
          ) : (
            <>
              <p className="text-[19px] font-semibold">Check your email</p>
              <p className="mt-1 text-[15px]">
                We sent a 6-digit code to{" "}
                <span className="font-semibold break-all">
                  {values.email}
                </span>
                . Enter it below to complete your quote request.
              </p>
            </>
          ))}

        {state.requestId && (
          <>
            <VerifyCode
              requestId={state.requestId}
              setIsVerified={setIsVerified}
            />
            {!isVerified && (
              <ResendCode
                requestId={state.requestId}
                initialSeconds={errors.email_verification ? 0 : 60}
              />
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-[18px] text-fg">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="firstName" className={labelClass}>
            First Name <span className={requiredMark}>*</span>
          </label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            autoComplete="given-name"
            defaultValue={values.firstName}
            className={inputClass}
          />
          <FieldError message={errors.firstName} />
        </div>
        <div>
          <label htmlFor="lastName" className={labelClass}>
            Last Name <span className={requiredMark}>*</span>
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            autoComplete="family-name"
            defaultValue={values.lastName}
            className={inputClass}
          />
          <FieldError message={errors.lastName} />
        </div>
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          Email <span className={requiredMark}>*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          defaultValue={values.email}
          className={inputClass}
        />
        <FieldError message={errors.email} />
      </div>

      <div>
        <label htmlFor="phone" className={labelClass}>
          Phone Number <span className={requiredMark}>*</span>
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={25}
          placeholder="e.g. 707-555-0123"
          defaultValue={values.phone}
          className={inputClass}
        />
        <FieldError message={errors.phone} />
      </div>

      {/* Mobile: Type & Year side by side, then Make & Model. */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-[18px] sm:grid-cols-4">
        <div>
          <label htmlFor="vehicleType" className={labelClass}>
            Vehicle Type <span className={requiredMark}>*</span>
          </label>
          <div className="relative">
            {/* key remounts the select so a failed submit keeps the choice; React only reads a select's defaultValue on mount. */}
            <select
              key={String(values.vehicleType ?? "")}
              id="vehicleType"
              name="vehicleType"
              defaultValue={values.vehicleType ?? ""}
              className={`${inputClass} pr-10 invalid:text-muted/70`}
              required
            >
              <option value="" disabled>
                Select
              </option>
              {vehicleTypes.map((option) => (
                <option
                  key={option.label}
                  value={option.value}
                  className="bg-card text-fg"
                >
                  {option.label}
                </option>
              ))}
              <option value="other" className="bg-card text-fg">
                Not sure
              </option>
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <FieldError message={errors.vehicleType} />
        </div>
        <div>
          <label htmlFor="vehicleYear" className={labelClass}>
            Vehicle Year <span className={requiredMark}>*</span>
          </label>
          <input
            id="vehicleYear"
            name="vehicleYear"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 2018"
            defaultValue={values.vehicleYear}
            className={inputClass}
          />
          <FieldError message={errors.vehicleYear} />
        </div>
        <div>
          <label htmlFor="vehicleMake" className={labelClass}>
            Make <span className={requiredMark}>*</span>
          </label>
          <input
            id="vehicleMake"
            name="vehicleMake"
            type="text"
            placeholder="e.g. Honda"
            defaultValue={values.vehicleMake}
            className={inputClass}
          />
          <FieldError message={errors.vehicleMake} />
        </div>
        <div>
          <label htmlFor="vehicleModel" className={labelClass}>
            Model <span className={requiredMark}>*</span>
          </label>
          <input
            id="vehicleModel"
            name="vehicleModel"
            type="text"
            placeholder="e.g. Accord"
            defaultValue={values.vehicleModel}
            className={inputClass}
          />
          <FieldError message={errors.vehicleModel} />
        </div>
      </div>

      <fieldset>
        <legend className={`${labelClass} flex items-center gap-3`}>
          <span>What Type of Film</span>
          {/* The film comparison is on the home page. The form lives in a modal sheet,
              so close the sheet on the way or it would still cover the page. */}
          <Link
            href="/#films"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
            className="text-[13px] font-normal text-brand-hi hover:underline"
          >
            Compare films
          </Link>
        </legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {filmOptions.map((option) => (
            <label key={option.value} className={optionCardClass}>
              <input
                type="radio"
                name="film"
                value={option.value}
                defaultChecked={values.film === option.value}
                className="sr-only"
              />
              <span className={optionTitleClass}>{option.label}</span>
              <span className={optionTextClass}>{option.description}</span>
            </label>
          ))}
        </div>

        {/* Not a film, so it sits apart: same radio group, quieter card. */}
        <div className="my-3 flex items-center gap-3 text-[13px] text-muted">
          <span className="h-px flex-1 bg-line" />
          or
          <span className="h-px flex-1 bg-line" />
        </div>
        <label className="relative flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-dashed border-white/25 px-4 py-3 transition-colors hover:border-white/40 has-[:checked]:border-solid has-[:checked]:border-brand has-[:checked]:bg-black has-[:checked]:shadow-[0_0_0_1px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
          <input
            type="radio"
            name="film"
            value="removal-only"
            defaultChecked={values.film === "removal-only"}
            className="sr-only"
          />
          <span className={optionTitleClass}>Removal Only</span>
          <span className={optionTextClass}>Just take the old tint off</span>
        </label>
        <FieldError message={errors.film} />
      </fieldset>

      <fieldset>
        <legend className={labelClass}>
          Which Windows Need Tint?{" "}
          <span className={`${hintClass} mt-0.5 block sm:mt-0 sm:inline`}>
            Pick all that apply. Red = tinted.
          </span>
        </legend>
        <WindowPicker name="windows" showFilmNotes selected={values.windows} />
        <FieldError message={errors.windows} />
      </fieldset>

      {/* group/removal: blocks after the fieldset react to removal windows being checked. */}
      <div className="group/removal space-y-[18px]">
        {/* group: the "Not sure" box hides itself once any removal window is checked. */}
        <fieldset className="group">
          <legend className={labelClass}>
            Which Windows Need Old Tint Removed?{" "}
            <span className={`${hintClass} mt-0.5 block sm:mt-0 sm:inline`}>
              Pick all that apply, or leave blank if none.
            </span>
          </legend>
          <WindowPicker
            name="removalWindows"
            selected={values.removalWindows}
          />
          <label className="mt-3 flex items-center gap-3 py-1 text-[15px] text-body group-has-[input[name=removalWindows]:checked]:hidden">
            <input
              type="checkbox"
              name="removalNotSure"
              defaultChecked={values.removalNotSure === "on"}
              className={checkboxClass}
            />
            <span>Not sure if I have old tint</span>
          </label>
          <FieldError message={errors.removalWindows} />
        </fieldset>

        <fieldset className="hidden group-has-[input[name=removalWindows]:checked]/removal:block">
          <legend className={labelClass}>
            Old Tint Condition <span className={requiredMark}>*</span>
          </legend>
          <ConditionPicker selected={values.oldTintCondition} />
        </fieldset>
        <FieldError message={errors.oldTintCondition} />
      </div>

      <div>
        <label htmlFor="comment" className={labelClass}>
          Comments
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={4}
          placeholder="Shade preference, timing, anything else we should know"
          defaultValue={values.comment}
          className={inputClass}
        />
        <FieldError message={errors.comment} />
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-[13px] leading-[1.4] text-muted">
          <input
            type="checkbox"
            name="terms"
            defaultChecked={values.terms === "on"}
            className={`${checkboxClass} mt-px`}
          />
          <span>
            I agree to the terms &amp; conditions provided by the company. By
            providing my email address, I agree to receive emails from the
            business about my quote and appointment.
          </span>
        </label>
        <FieldError message={errors.terms} />
      </div>

      <div>
        <Turnstile action="quote" resetKey={state} onStatusChange={setBotCheck} />
        {botCheck === "error" && (
          <FieldError
            message={`Our security check couldn't load. Try refreshing the page or turning off your ad blocker, or call us at ${CONTACT.phoneDisplay}.`}
          />
        )}
      </div>

      {/* Disabled until the security check hands over a token, so a quick submit can't fail on a missing one. */}
      <button
        type="submit"
        disabled={isPending || botCheck !== "ready"}
        className="min-h-[50px] w-full cursor-pointer rounded-full bg-brand px-6 text-[17px] text-white transition-colors hover:bg-brand-dk disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Sending..." : "Request My Free Quote"}
      </button>
      <FieldError message={errors.form} />
    </form>
  );
}
