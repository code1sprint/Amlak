"use client";

import * as React from "react";
import type { ChatTheme } from "@/constants/chat-themes";
import { useTheme } from "next-themes";

interface ChatDoodleWallpaperProps {
  theme: ChatTheme;
  opacity?: number; // 0 to 100
  className?: string;
}

export function ChatDoodleWallpaper({
  theme,
  opacity = 6,
  className,
}: ChatDoodleWallpaperProps) {
  const { resolvedTheme, forcedTheme } = useTheme();
  const isDark = (forcedTheme ?? resolvedTheme) === "dark";
  const strokeColor = isDark ? theme.doodleColorDark : theme.doodleColorLight;

  if (opacity <= 0) return null;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden"
      style={{ opacity: opacity / 100 }}
    >
      <svg
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id="amlak-chat-doodle"
            width="200"
            height="200"
            patternUnits="userSpaceOnUse"
          >
            <g
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* 1. Villa / House facade (top-left) */}
              <g transform="translate(18, 16)">
                {/* Roof */}
                <path d="M0 18 L18 4 L36 18" />
                {/* House body */}
                <path d="M4 18 L4 36 L32 36 L32 18" />
                {/* Door */}
                <path d="M14 36 L14 24 L22 24 L22 36" />
                {/* Window */}
                <rect x="7" y="21" width="4" height="4" />
                <rect x="25" y="21" width="4" height="4" />
                {/* Chimney */}
                <path d="M26 9 L26 4 L30 4 L30 12" />
              </g>

              {/* 2. Key symbol (top-right) */}
              <g transform="translate(130, 22)">
                <circle cx="10" cy="10" r="7" />
                <circle cx="10" cy="10" r="3" />
                <path d="M17 10 L38 10" />
                <path d="M32 10 L32 16" />
                <path d="M37 10 L37 15" />
              </g>

              {/* 3. Architectural Set Square / Ruler (center-left) */}
              <g transform="translate(24, 95)">
                <polygon points="0,32 32,32 32,0" />
                <polygon points="8,26 26,26 26,8" strokeWidth="0.9" />
                <line x1="32" y1="6" x2="28" y2="6" strokeWidth="0.8" />
                <line x1="32" y1="12" x2="28" y2="12" strokeWidth="0.8" />
                <line x1="32" y1="18" x2="28" y2="18" strokeWidth="0.8" />
                <line x1="6" y1="32" x2="6" y2="28" strokeWidth="0.8" />
                <line x1="12" y1="32" x2="12" y2="28" strokeWidth="0.8" />
                <line x1="18" y1="32" x2="18" y2="28" strokeWidth="0.8" />
              </g>

              {/* 4. Location Pin / Map Marker (center) */}
              <g transform="translate(105, 82)">
                <path d="M14 2 C7.37 2 2 7.37 2 14 C2 23 14 34 14 34 C14 34 26 23 26 14 C26 7.37 20.63 2 14 2 Z" />
                <circle cx="14" cy="14" r="4.5" />
              </g>

              {/* 5. Modern Commercial Tower (center-right) */}
              <g transform="translate(155, 90)">
                <rect x="0" y="0" width="22" height="42" rx="2" />
                <line x1="5" y1="8" x2="17" y2="8" />
                <line x1="5" y1="15" x2="17" y2="15" />
                <line x1="5" y1="22" x2="17" y2="22" />
                <line x1="5" y1="29" x2="17" y2="29" />
                <rect x="7" y="36" width="8" height="6" />
              </g>

              {/* 6. Blueprint / Floor plan corner (bottom-left) */}
              <g transform="translate(18, 150)">
                {/* Walls */}
                <path d="M0 0 L36 0 L36 32 L0 32 Z" strokeDasharray="3 2" />
                {/* Room division */}
                <line x1="18" y1="0" x2="18" y2="32" />
                {/* Door arc swing */}
                <path d="M18 10 A12 12 0 0 1 30 22" strokeWidth="0.9" />
                <line x1="18" y1="10" x2="18" y2="22" />
              </g>

              {/* 7. Property Deed / Contract with Ribbon (bottom-center) */}
              <g transform="translate(85, 145)">
                <rect x="0" y="0" width="26" height="34" rx="2" />
                <line x1="5" y1="7" x2="21" y2="7" strokeWidth="0.9" />
                <line x1="5" y1="13" x2="21" y2="13" strokeWidth="0.9" />
                <line x1="5" y1="19" x2="15" y2="19" strokeWidth="0.9" />
                {/* Seal / Stamp */}
                <circle cx="18" cy="24" r="4" strokeWidth="0.9" />
              </g>

              {/* 8. Compass Rose / North arrow (bottom-right) */}
              <g transform="translate(145, 148)">
                <circle cx="16" cy="16" r="14" strokeWidth="0.8" />
                {/* Diamond Needle */}
                <polygon points="16,4 19,16 16,16" fill={strokeColor} />
                <polygon points="16,4 13,16 16,16" />
                <polygon points="16,28 19,16 16,16" />
                <polygon points="16,28 13,16 16,16" fill={strokeColor} />
                <text
                  x="16"
                  y="2"
                  fontSize="6"
                  textAnchor="middle"
                  fill={strokeColor}
                  fontWeight="bold"
                >
                  N
                </text>
              </g>

              {/* Tiny decorative architectural plus/cross dots */}
              <circle cx="85" cy="40" r="1" fill={strokeColor} />
              <circle cx="180" cy="30" r="1" fill={strokeColor} />
              <circle cx="75" cy="115" r="1" fill={strokeColor} />
              <circle cx="130" cy="120" r="1" fill={strokeColor} />
              <circle cx="65" cy="175" r="1" fill={strokeColor} />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#amlak-chat-doodle)" />
      </svg>
    </div>
  );
}
