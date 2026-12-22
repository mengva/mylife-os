/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import React from 'react'

function VerifyOtp() {
    return (
        <div>

        </div>
    )
}

// Step of a flow (or a stub): no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("verifyOtp", { path: "/verify-otp", index: false })
}

export default VerifyOtp
