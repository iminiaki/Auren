import { useId } from "react";

/**
 * The Auren ribbon mark as inline SVG, generated from public/auren-logo.svg.
 * Each layer carries a class (am-fold, am-left, am-crown, am-front, am-rim)
 * so it can be animated on its own. Gradient ids are unique per instance.
 */
export function AurenMark({ className }: { className?: string }) {
  const u = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 725 498" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <g className="am-part am-fold">
      <path d="M334.318 296.845C385.507 282.884 434.981 324.276 480.537 363.464C545.441 418.571 605.937 474.413 680.148 485.435C685.046 486.17 686.149 487.86 683.601 489.354C678.262 492.464 664.718 494.203 648.798 494.203H522.418C486.66 494.203 466.086 482.251 446.982 457.024L348.034 319.378L334.318 296.845Z" fill={`url(#${u}-0)`}/>
      <path d="M334.318 296.845C385.507 282.884 434.981 324.276 480.537 363.464C545.441 418.571 605.937 474.413 680.148 485.435C685.046 486.17 686.149 487.86 683.601 489.354C678.262 492.464 664.718 494.203 648.798 494.203H522.418C486.66 494.203 466.086 482.251 446.982 457.024L348.034 319.378L334.318 296.845Z" fill={`url(#${u}-1)`}/>
      </g>
      <g className="am-part am-left">
      <path d="M138.136 271.128C177.568 202.55 228.512 157.24 292.192 157.24C339.217 157.24 383.058 183.201 415.143 211.857C341.666 236.594 284.599 294.151 229.982 359.3C205.979 387.956 180.018 418.571 151.852 444.288C117.195 476.446 80.5794 490.456 35.0239 493.738C16.2874 495.085 12.8095 481.173 21.5777 466.674L138.136 271.128Z" fill={`url(#${u}-2)`}/>
      <path d="M138.136 271.128C177.568 202.55 228.512 157.24 292.192 157.24C339.217 157.24 383.058 183.201 415.143 211.857C341.666 236.594 284.599 294.151 229.982 359.3C205.979 387.956 180.018 418.571 151.852 444.288C117.195 476.446 80.5794 490.456 35.0239 493.738C16.2874 495.085 12.8095 481.173 21.5777 466.674L138.136 271.128Z" fill={`url(#${u}-3)`}/>
      </g>
      <g className="am-part am-crown">
      <path d="M138.136 273.578L265.005 59.5159C286.803 22.7776 320.603 1.71436 359.79 1.71436C400.202 1.71436 434.736 22.5327 456.779 59.5159L584.138 269.781C538.828 241.983 482.006 220.185 412.693 212.102C379.384 181.487 334.318 157.485 291.947 157.485C227.777 157.485 177.813 207.939 138.136 273.578Z" fill={`url(#${u}-4)`}/>
      <path d="M138.136 273.578L265.005 59.5159C286.803 22.7776 320.603 1.71436 359.79 1.71436C400.202 1.71436 434.736 22.5327 456.779 59.5159L584.138 269.781C538.828 241.983 482.006 220.185 412.693 212.102C379.384 181.487 334.318 157.485 291.947 157.485C227.777 157.485 177.813 207.939 138.136 273.578Z" fill={`url(#${u}-5)`}/>
      <path d="M138.136 273.578L265.005 59.5159C286.803 22.7776 320.603 1.71436 359.79 1.71436C400.202 1.71436 434.736 22.5327 456.779 59.5159L584.138 269.781C538.828 241.983 482.006 220.185 412.693 212.102C379.384 181.487 334.318 157.485 291.947 157.485C227.777 157.485 177.813 207.939 138.136 273.578Z" fill={`url(#${u}-6)`}/>
      <path className="am-rim" pathLength={1} d="M138.136 273.578L265.005 59.5159C286.803 22.7776 320.603 1.71436 359.79 1.71436C400.202 1.71436 434.736 22.5327 456.779 59.5159L584.138 269.781" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke={`url(#${u}-7)`}/>
      </g>
      <g className="am-part am-front">
      <path d="M154.79 441.594C201.815 394.814 257.902 312.765 318.888 263.046C364.198 226.063 412.693 202.305 459.963 202.305C514.58 202.305 559.156 227.532 585.608 270.638L704.885 465.449C714.437 481.1 706.379 494.301 687.544 492.905C614.802 487.492 562.12 440.467 505.763 395.549C447.962 349.013 400.692 311.05 342.4 311.05C271.618 311.05 217 375.71 154.79 441.594Z" fill={`url(#${u}-8)`}/>
      <path d="M154.79 441.594C201.815 394.814 257.902 312.765 318.888 263.046C364.198 226.063 412.693 202.305 459.963 202.305C514.58 202.305 559.156 227.532 585.608 270.638L704.885 465.449C714.437 481.1 706.379 494.301 687.544 492.905C614.802 487.492 562.12 440.467 505.763 395.549C447.962 349.013 400.692 311.05 342.4 311.05C271.618 311.05 217 375.71 154.79 441.594Z" fill={`url(#${u}-9)`}/>
      <path d="M154.79 441.594C201.815 394.814 257.902 312.765 318.888 263.046C364.198 226.063 412.693 202.305 459.963 202.305C514.58 202.305 559.156 227.532 585.608 270.638L704.885 465.449C714.437 481.1 706.379 494.301 687.544 492.905C614.802 487.492 562.12 440.467 505.763 395.549C447.962 349.013 400.692 311.05 342.4 311.05C271.618 311.05 217 375.71 154.79 441.594Z" fill={`url(#${u}-10)`}/>
      <path d="M154.79 441.594C201.815 394.814 257.902 312.765 318.888 263.046C364.198 226.063 412.693 202.305 459.963 202.305C514.58 202.305 559.156 227.532 585.608 270.638L704.885 465.449C714.437 481.1 706.379 494.301 687.544 492.905C614.802 487.492 562.12 440.467 505.763 395.549C447.962 349.013 400.692 311.05 342.4 311.05C271.618 311.05 217 375.71 154.79 441.594Z" fill={`url(#${u}-11)`}/>
      <path className="am-rim" pathLength={1} d="M154.79 441.594C201.815 394.814 257.902 312.765 318.888 263.046C364.198 226.063 412.693 202.305 459.963 202.305C514.58 202.305 559.156 227.532 585.608 270.638L704.885 465.449" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" stroke={`url(#${u}-12)`}/>
      </g>
      <defs>
      <linearGradient id={`${u}-0`} x1="482.496" y1="494.742" x2="548.625" y2="399.223" gradientUnits="userSpaceOnUse">
      <stop stopColor="#8518C0"/>
      <stop offset="0.24" stopColor="#510894"/>
      <stop offset="0.48" stopColor="#270645"/>
      <stop offset="0.73" stopColor="#190928"/>
      <stop offset="1" stopColor="#140623"/>
      </linearGradient>
      <linearGradient id={`${u}-1`} x1="470.25" y1="445.758" x2="617.203" y2="484.945" gradientUnits="userSpaceOnUse">
      <stop stopColor="#22062E" stopOpacity="0"/>
      <stop offset="0.64" stopColor="#1B0B38" stopOpacity="0.91"/>
      <stop offset="1" stopColor="#150828"/>
      </linearGradient>
      <linearGradient id={`${u}-2`} x1="68.5777" y1="502.09" x2="274.312" y2="198.387" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFB2F1"/>
      <stop offset="0.17" stopColor="#F25BE1"/>
      <stop offset="0.34" stopColor="#CB15BF"/>
      <stop offset="0.56" stopColor="#710B76"/>
      <stop offset="0.79" stopColor="#320A40"/>
      <stop offset="1" stopColor="#200928"/>
      </linearGradient>
      <radialGradient id={`${u}-3`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(73.4762 484.945) rotate(-18) scale(139.605 58.7812)">
      <stop stopColor="#FFAFF6" stopOpacity="0.54"/>
      <stop offset="1" stopColor="#FF46E8" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={`${u}-4`} x1="237.574" y1="53.8827" x2="492.293" y2="193.488" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFA9F4"/>
      <stop offset="0.18" stopColor="#EC5DEF"/>
      <stop offset="0.36" stopColor="#BC25DF"/>
      <stop offset="0.55" stopColor="#721BD0"/>
      <stop offset="0.78" stopColor="#321098"/>
      <stop offset="1" stopColor="#170D43"/>
      </linearGradient>
      <radialGradient id={`${u}-5`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(284.109 31.8398) rotate(-50) scale(127.359 56.332)">
      <stop stopColor="#FFD5FF" stopOpacity="0.86"/>
      <stop offset="0.36" stopColor="#FFA9FA" stopOpacity="0.53"/>
      <stop offset="1" stopColor="#F378FB" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={`${u}-6`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(413.918 12.246) rotate(-30) scale(120.012 102.867)">
      <stop stopColor="#CF4EFF" stopOpacity="0.53"/>
      <stop offset="1" stopColor="#9726F8" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={`${u}-7`} x1="279.211" y1="66.1288" x2="536.379" y2="269.414" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFD0FF" stopOpacity="0.72"/>
      <stop offset="0.44" stopColor="#D78BFE" stopOpacity="0.45"/>
      <stop offset="1" stopColor="#AB53FF" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={`${u}-8`} x1="337.993" y1="232.676" x2="622.102" y2="455.555" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFA7FF"/>
      <stop offset="0.12" stopColor="#F077FF"/>
      <stop offset="0.29" stopColor="#A338F7"/>
      <stop offset="0.48" stopColor="#5C29DD"/>
      <stop offset="0.72" stopColor="#3316B6"/>
      <stop offset="0.91" stopColor="#26139B"/>
      <stop offset="1" stopColor="#29139F"/>
      </linearGradient>
      <radialGradient id={`${u}-9`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(497.192 191.039) rotate(8) scale(161.648 129.809)">
      <stop stopColor="#B88BFF" stopOpacity="0.75"/>
      <stop offset="0.34" stopColor="#885AFF" stopOpacity="0.67"/>
      <stop offset="0.67" stopColor="#623CFC" stopOpacity="0.4"/>
      <stop offset="1" stopColor="#5125FA" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={`${u}-10`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(301.254 286.559) rotate(-42) scale(200.836 36.7383)">
      <stop stopColor="#FFF0FF" stopOpacity="0.94"/>
      <stop offset="0.35" stopColor="#FFB8FC" stopOpacity="0.61"/>
      <stop offset="1" stopColor="#F166F6" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={`${u}-11`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(680.883 509.438) rotate(14) scale(178.793 41.6367)">
      <stop stopColor="#793EFF" stopOpacity="0.95"/>
      <stop offset="0.37" stopColor="#6628FF" stopOpacity="0.65"/>
      <stop offset="1" stopColor="#662CFA" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={`${u}-12`} x1="286.559" y1="284.11" x2="580.465" y2="276.762" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFC6FF" stopOpacity="0"/>
      <stop offset="0.24" stopColor="#FFD0FF" stopOpacity="0.62"/>
      <stop offset="0.69" stopColor="#D3B8FF" stopOpacity="0.55"/>
      <stop offset="1" stopColor="#9974FF" stopOpacity="0.15"/>
      </linearGradient>
      </defs>
    </svg>
  );
}
