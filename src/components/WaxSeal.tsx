import type { CSSProperties } from 'react';
import {
  WAX_SEAL_ANCHOR,
  WAX_SEAL_PARTICLES,
  type WaxSealPhase,
} from '../utils/waxSealLogic';

interface WaxSealProps {
  phase: WaxSealPhase;
}

const WAX_SCALLOP_PATH =
  'M50 5.5 C57 4.8 63 7.2 69 9.5 C75 11.4 81.5 15.2 85.2 21.2 C89.2 27.5 92.8 33.8 93.8 41.2 C95.2 48.2 94.6 55.6 92.6 62.6 C90.8 69.8 87.2 76.8 81.6 82.2 C75.8 87.6 68.5 91.6 61.2 93.4 C53.8 95.1 46.2 94.8 38.8 93.1 C31.4 91.2 24.4 87.8 18.8 82.2 C13.2 76.4 8.9 69.2 7.2 61.5 C5.4 53.8 5.2 45.8 7.1 38.2 C9.0 30.8 12.8 24.1 18.2 18.6 C23.6 13.0 30.6 9.1 38.0 7.2 C42.1 6.1 46.1 5.8 50 5.5 Z';

const PINE_TREE_PATH =
  'M50 30.5 L40.5 44.2 H45.8 L37.8 55.8 H44.2 L35.5 67.5 H47.2 V72.8 H52.8 V67.5 H64.5 L55.8 55.8 H62.2 L54.2 44.2 H59.5 Z';

function WaxMedallionArtwork({
  idPrefix,
  showTree = true,
}: {
  idPrefix: string;
  showTree?: boolean;
}) {
  const bodyGradId = `${idPrefix}BodyGrad`;
  const wellGradId = `${idPrefix}WellGrad`;
  const treeGradId = `${idPrefix}TreeGrad`;

  return (
    <>
      <defs>
        <radialGradient id={bodyGradId} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#94AE67" />
          <stop offset="52%" stopColor="#728B4B" />
          <stop offset="100%" stopColor="#4F6531" />
        </radialGradient>
        <radialGradient id={wellGradId} cx="44%" cy="38%" r="64%">
          <stop offset="0%" stopColor="#698144" />
          <stop offset="72%" stopColor="#576E36" />
          <stop offset="100%" stopColor="#435728" />
        </radialGradient>
        <linearGradient id={treeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEF" />
          <stop offset="100%" stopColor="#EADCB9" />
        </linearGradient>
      </defs>

      {/* Outer scalloped sealing wax body */}
      <path
        d={WAX_SCALLOP_PATH}
        fill={`url(#${bodyGradId})`}
        stroke="#1C2012"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Top-left rim highlight */}
      <path
        d="M17 31 C22 19 34 11 49 10.5 C61 10.2 72 14.2 79 22"
        fill="none"
        stroke="rgba(255, 250, 224, 0.42)"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Recessed circular die impression */}
      <circle
        cx="50"
        cy="50"
        r="31.5"
        fill={`url(#${wellGradId})`}
        stroke="#384921"
        strokeWidth="2.6"
      />
      <circle
        cx="50"
        cy="50"
        r="29.4"
        fill="none"
        stroke="rgba(225, 240, 190, 0.32)"
        strokeWidth="1.2"
      />

      {showTree ? (
        <g className="ce-wax-emboss-tree">
          <path
            d={PINE_TREE_PATH}
            transform="translate(1.2, 1.8)"
            fill="rgba(28, 36, 16, 0.42)"
          />
          <path
            d={PINE_TREE_PATH}
            fill={`url(#${treeGradId})`}
            stroke="#36461F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      ) : null}
    </>
  );
}

export function WaxSeal({ phase }: WaxSealProps) {
  const style = {
    left: `${WAX_SEAL_ANCHOR.leftPct}%`,
    top: `${WAX_SEAL_ANCHOR.topPct}%`,
    width: `${WAX_SEAL_ANCHOR.widthPct}%`,
  };

  return (
    <div className="ce-wax-dock" aria-hidden="true">
      <div
        className={`ce-wax-layer is-${phase}`}
        style={style}
        data-wax-phase={phase}
      >
      {phase === 'idle' ? <div className="ce-wax-idle-aura" /> : null}

      {phase === 'breaking' ? (
        <div className="ce-wax-break">
          <div className="ce-wax-paper-mask ce-wax-paper-mask-fade">
            <svg viewBox="0 0 100 100" className="ce-wax-svg">
              <circle cx="50" cy="50" r="46" fill="#FFF2D6" />
              <path
                d="M6 12 L50 50 L94 12 M4 84 L40 42 M96 84 L60 42"
                fill="none"
                stroke="#231B16"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="ce-wax-half ce-wax-half-left">
            <svg viewBox="0 0 100 100" className="ce-wax-svg">
              <defs>
                <clipPath id="ceWaxSplitLeft">
                  <polygon points="0,0 56,0 48,34 55,54 44,76 52,100 0,100" />
                </clipPath>
              </defs>
              <g clipPath="url(#ceWaxSplitLeft)">
                <WaxMedallionArtwork idPrefix="ceWaxLeft" />
              </g>
            </svg>
          </div>

          <div className="ce-wax-half ce-wax-half-right">
            <svg viewBox="0 0 100 100" className="ce-wax-svg">
              <defs>
                <clipPath id="ceWaxSplitRight">
                  <polygon points="56,0 100,0 100,100 52,100 44,76 55,54 48,34" />
                </clipPath>
              </defs>
              <g clipPath="url(#ceWaxSplitRight)">
                <WaxMedallionArtwork idPrefix="ceWaxRight" />
              </g>
            </svg>
          </div>

          <div className="ce-wax-crack-bloom" />

          <svg viewBox="0 0 100 100" className="ce-wax-cracks">
            <path
              className="ce-wax-crack-glow"
              d="M54 8 L48 34 L55 54 L44 76 L51 94"
            />
            <path
              className="ce-wax-crack-line"
              d="M54 8 L48 34 L55 54 L44 76 L51 94"
            />
            <path className="ce-wax-crack-branch" d="M48 34 L29 24" />
            <path className="ce-wax-crack-branch" d="M55 54 L75 46" />
            <path className="ce-wax-crack-branch" d="M46 69 L31 76" />
          </svg>

          {WAX_SEAL_PARTICLES.map((particle) => (
            <span
              key={particle.id}
              className={`ce-wax-particle is-${particle.kind}`}
              style={
                {
                  '--wx': `${particle.xPct}%`,
                  '--wy': `${particle.yPct}%`,
                  '--wdx': `${particle.dxPct * 3.2}%`,
                  '--wdy': `${particle.dyPct * 3.2}%`,
                  '--wrot': `${particle.rotDeg}deg`,
                  '--wsize': `${particle.sizePct}%`,
                  '--wdelay': `${particle.delayMs}ms`,
                  '--wdur': `${particle.durationMs}ms`,
                  '--wcolor': particle.color,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      {phase === 'sealing' ? (
        <div className="ce-wax-seal-flow">
          {/* Bare paper vertex under the flap while molten wax blooms and is stamped */}
          <div className="ce-wax-paper-mask">
            <svg viewBox="0 0 100 100" className="ce-wax-svg">
              <circle cx="50" cy="50" r="46" fill="#FFF2D6" />
              <path
                d="M6 12 L50 50 L94 12 M4 84 L40 42 M96 84 L60 42"
                fill="none"
                stroke="#231B16"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Warm wax drop -> squish -> freshly embossed medallion */}
          <div className="ce-wax-molten">
            <svg viewBox="0 0 100 100" className="ce-wax-svg">
              <WaxMedallionArtwork idPrefix="ceWaxMolten" showTree />
            </svg>
            <div className="ce-wax-sheen" />
          </div>

          {/* Grounded shadow under descending brass stamp */}
          <div className="ce-wax-stamp-shadow" />

          {/* Turned walnut handle + engraved brass seal stamper */}
          <div className="ce-wax-stamper">
            <svg viewBox="0 0 120 170" className="ce-wax-stamper-svg">
              <defs>
                <linearGradient id="ceWoodHandle" x1="15%" y1="0%" x2="85%" y2="0%">
                  <stop offset="0%" stopColor="#9C5D39" />
                  <stop offset="32%" stopColor="#7A4225" />
                  <stop offset="78%" stopColor="#5A2E17" />
                  <stop offset="100%" stopColor="#3F1E0E" />
                </linearGradient>
                <linearGradient id="ceBrassCollar" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F5DC93" />
                  <stop offset="38%" stopColor="#D7AA47" />
                  <stop offset="78%" stopColor="#A97B23" />
                  <stop offset="100%" stopColor="#7F5712" />
                </linearGradient>
                <linearGradient id="ceBrassFace" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E6BF64" />
                  <stop offset="100%" stopColor="#9B6E1D" />
                </linearGradient>
              </defs>

              {/* Turned wooden finial knob */}
              <path
                d="M60 8 C78 8 92 22 92 40 C92 55 81 66 73 77 C69 83 70 92 73 99 H47 C50 92 51 83 47 77 C39 66 28 55 28 40 C28 22 42 8 60 8 Z"
                fill="url(#ceWoodHandle)"
                stroke="#23160F"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Specular wood lathe highlight */}
              <path
                d="M44 21 C38 29 38 44 45 57"
                fill="none"
                stroke="rgba(255, 224, 188, 0.45)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Brass mounting ferrule */}
              <path
                d="M42 98 H78 L84 114 H36 Z"
                fill="url(#ceBrassCollar)"
                stroke="#23160F"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Heavy circular brass stamp base */}
              <path
                d="M24 114 H96 V134 C96 146 80 155 60 155 C40 155 24 146 24 134 Z"
                fill="url(#ceBrassCollar)"
                stroke="#23160F"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <ellipse
                cx="60"
                cy="114"
                rx="36"
                ry="11"
                fill="url(#ceBrassFace)"
                stroke="#23160F"
                strokeWidth="2.8"
              />
              <path
                d="M33 128 C37 139 48 144 60 144"
                fill="none"
                stroke="rgba(255, 246, 206, 0.55)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
