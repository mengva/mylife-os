import Link from "next/link"
import type { Metadata } from "next"
import { LoginOtpForm } from "./components/form/login-otp-form"

export const metadata: Metadata = {
  title: "MyLife OS · Login OTP",
}

export default function LoginOtpPage() {
  return (
    <main className="login-shell">
      <section className="brand-panel">
        <Link href="/" className="brand-logo" aria-label="MyLife OS home">
          <svg width="40" height="40" viewBox="0 0 96 96" aria-hidden="true">
            <defs>
              <clipPath id="otp-logo-clip">
                <rect width="96" height="96" rx="26" />
              </clipPath>
            </defs>
            <g clipPath="url(#otp-logo-clip)">
              <rect width="96" height="96" fill="var(--p-w2)" />
              <circle cx="66" cy="31" r="9" fill="var(--p-sun)" />
              <path
                d="M0 58 C16 46 32 70 48 58 S80 46 96 58 V96 H0Z"
                fill="var(--p-w1)"
              />
              <path
                d="M0 72 C16 60 32 84 48 72 S80 60 96 72 V96 H0Z"
                fill="var(--p-deep)"
              />
              <path
                d="M0 85 C16 75 32 95 48 85 S80 75 96 85 V96 H0Z"
                fill="var(--p-w3)"
              />
            </g>
          </svg>
          <span>MyLife OS</span>
        </Link>
        <div className="brand-copy">
          <h1>Your life and money, in one place</h1>
          <p>
            A calm workspace for planning your days, building habits, and
            tracking every kip.
          </p>
        </div>
        <svg
          className="brand-waves"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 90 C100 40 200 140 300 90 S500 40 600 90 V200 H0Z"
            fill="var(--p-w1)"
          />
          <path
            d="M0 120 C120 80 220 170 320 120 S520 80 600 125 V200 H0Z"
            fill="var(--p-w2)"
          />
          <path
            d="M0 155 C110 125 230 190 340 150 S530 125 600 160 V200 H0Z"
            fill="var(--p-w3)"
          />
        </svg>
      </section>

      <section className="form-panel">
        <div className="form-center">
          <div className="login-form-container">
            <LoginOtpForm />
          </div>
        </div>
      </section>
    </main>
  )
}
