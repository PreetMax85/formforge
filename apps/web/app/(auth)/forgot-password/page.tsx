"use client";

import Link from "next/link";
import AuthShell from "../_components/AuthShell";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      footer={
        <>
          <span
            style={{
              fontFamily: "var(--font-sans)",
              fontSize:   "13px",
              color:      "#8b8b96",
            }}
          >
            Remembered it?
          </span>
          <Link
            href="/login"
            style={{
              fontFamily:     "var(--font-sans)",
              fontSize:       "13px",
              fontWeight:     600,
              color:          "#9b9cff",
              textDecoration: "none",
            }}
          >
            Log in
          </Link>
        </>
      }
    >
      <div
        style={{
          padding:       "16px",
          background:    "#1e1e1e",
          border:        "1px solid #3c3c3c",
          fontFamily:    "var(--font-sans)",
          fontSize:      "12px",
          color:         "#9ca3af",
          lineHeight:    1.6,
        }}
      >
        If you’ve lost access to your account, please contact the project maintainer for assistance.
      </div>
    </AuthShell>
  );
}
