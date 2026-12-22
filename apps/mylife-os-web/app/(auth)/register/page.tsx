/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import React from 'react'

function Register() {
    return (
        <div>

        </div>
    )
}

// Step of a flow (or a stub): no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("register", { path: "/register", index: false })
}

export default Register
