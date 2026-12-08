"use client";

import { useId } from "react";

type MylifeOsLogoProps = {
    width?: number | string;
    height?: number | string;
    className?: string;
};

export function MyLifeOsLogo({
    width = 40,
    height = 40,
    className,
}: MylifeOsLogoProps) {
    const clipId = useId();

    return (
        <svg
            width={width}
            height={height}
            viewBox="0 0 96 96"
            aria-hidden="true"
            className={className}
        >
            <defs>
                <clipPath id={clipId}>
                    <rect width="96" height="96" rx="26" />
                </clipPath>
            </defs>
            <g clipPath={`url(#${clipId})`}>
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
    );
}