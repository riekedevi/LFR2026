import React from 'react';
import type { FlowerDesignId } from '../types';

interface FlowerBouquetArtProps {
  design: Exclude<FlowerDesignId, 'none'>;
  animated?: boolean;
  className?: string;
}

function bloomProps(animated: boolean, delayMs: number): React.SVGProps<SVGGElement> {
  if (!animated) return {};
  return {
    className: 'flower-bloom',
    style: { animationDelay: `${delayMs}ms` },
  };
}

function wrapProps(animated: boolean, delayMs = 60): React.SVGProps<SVGGElement> {
  if (!animated) return {};
  return {
    className: 'flower-wrap',
    style: { animationDelay: `${delayMs}ms` },
  };
}

function BouquetPaperWrap({
  backColor,
  frontColor,
  trimColor,
  ribbonColor,
  ribbonLight,
  animated,
}: {
  backColor: string;
  frontColor: string;
  trimColor: string;
  ribbonColor: string;
  ribbonLight: string;
  animated: boolean;
}) {
  return (
    <g {...wrapProps(animated, 40)}>
      {/* Inner tissue ruffle peeking behind flowers */}
      <path
        d="M84 148 Q120 116 150 132 Q180 114 216 148 L194 252 L106 252 Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
        stroke={trimColor}
        strokeWidth="1.2"
      />
      {/* Back paper wings */}
      <path
        d="M66 156 L150 124 L234 156 L192 276 Q150 288 108 276 Z"
        fill={backColor}
      />
      {/* Left front diagonal fold */}
      <path
        d="M72 184 L150 232 L150 314 Q130 314 122 308 Z"
        fill={frontColor}
        stroke={trimColor}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Right front diagonal fold */}
      <path
        d="M228 184 L150 232 L150 314 Q170 314 178 308 Z"
        fill={frontColor}
        stroke={trimColor}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Lower crisp collar */}
      <path
        d="M116 258 Q150 268 184 258 L174 308 Q150 318 126 308 Z"
        fill={backColor}
        opacity="0.35"
      />
      {/* Satin ribbon waist */}
      <path
        d="M116 238 Q150 248 184 238 L182 252 Q150 262 118 252 Z"
        fill={ribbonColor}
      />
      {/* Ribbon tails */}
      <path
        d="M144 248 Q128 278 118 302 L130 298 L138 306 Q146 278 150 250 Z"
        fill={ribbonColor}
      />
      <path
        d="M156 248 Q172 278 182 302 L170 298 L162 306 Q154 278 150 250 Z"
        fill={ribbonColor}
      />
      {/* Bow loops */}
      <path
        d="M148 244 C118 224 102 248 118 258 C130 264 144 254 148 246 Z"
        fill={ribbonLight}
        stroke={ribbonColor}
        strokeWidth="1.2"
      />
      <path
        d="M152 244 C182 224 198 248 182 258 C170 264 156 254 152 246 Z"
        fill={ribbonLight}
        stroke={ribbonColor}
        strokeWidth="1.2"
      />
      {/* Bow knot */}
      <ellipse cx="150" cy="245" rx="9" ry="7.5" fill={ribbonColor} />
      <ellipse cx="148" cy="243" rx="3" ry="2" fill="#FFFFFF" fillOpacity="0.45" />
    </g>
  );
}

function FoliageCluster({ color = '#4F8A64', light = '#74B488' }: { color?: string; light?: string }) {
  return (
    <g>
      <path d="M128 190 Q88 154 70 116 Q104 128 134 176 Z" fill={color} />
      <path d="M172 190 Q212 154 230 116 Q196 128 166 176 Z" fill={color} />
      <path d="M110 186 Q64 166 56 144 Q90 144 120 176 Z" fill={light} />
      <path d="M190 186 Q236 166 244 144 Q210 144 180 176 Z" fill={light} />
      <path d="M148 182 Q144 114 150 68 Q162 114 154 182 Z" fill={light} opacity="0.7" />
    </g>
  );
}

function RoseHead({
  cx,
  cy,
  scale = 1,
  outer,
  mid,
  inner,
  center,
}: {
  cx: number;
  cy: number;
  scale?: number;
  outer: string;
  mid: string;
  inner: string;
  center: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={`o-${a}`}
          cx={0}
          cy={-16}
          rx={15}
          ry={17}
          fill={outer}
          transform={`rotate(${a})`}
        />
      ))}
      {[30, 90, 150, 210, 270, 330].map((a) => (
        <ellipse
          key={`m-${a}`}
          cx={0}
          cy={-10}
          rx={12}
          ry={13}
          fill={mid}
          transform={`rotate(${a})`}
        />
      ))}
      {[15, 105, 195, 285].map((a) => (
        <ellipse
          key={`i-${a}`}
          cx={0}
          cy={-5.5}
          rx={8.5}
          ry={9.5}
          fill={inner}
          transform={`rotate(${a})`}
        />
      ))}
      <circle cx={0} cy={0} r={6.5} fill={center} />
      <path
        d="M-3 1 C-4 -3 3 -4 3 0 C3 3 -2 4 -4 1"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
  );
}

function PeonyHead({
  cx,
  cy,
  scale = 1,
  outer,
  mid,
  inner,
}: {
  cx: number;
  cy: number;
  scale?: number;
  outer: string;
  mid: string;
  inner: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
        <path
          key={`po-${a}`}
          d="M0 0 C-14 -12 -16 -32 0 -34 C16 -32 14 -12 0 0 Z"
          fill={outer}
          opacity="0.96"
          transform={`rotate(${a})`}
        />
      ))}
      {[18, 63, 108, 153, 198, 243, 288, 333].map((a) => (
        <path
          key={`pm-${a}`}
          d="M0 0 C-12 -10 -13 -24 0 -25 C13 -24 12 -10 0 0 Z"
          fill={mid}
          transform={`rotate(${a})`}
        />
      ))}
      {[0, 52, 104, 156, 208, 260, 312].map((a) => (
        <ellipse
          key={`pi-${a}`}
          cx={0}
          cy={-8}
          rx={8}
          ry={10}
          fill={inner}
          transform={`rotate(${a})`}
        />
      ))}
      <circle cx={0} cy={0} r={5} fill="#FDE68A" />
    </g>
  );
}

function TulipHead({
  cx,
  cy,
  rotate = 0,
  scale = 1,
  sideColor,
  centerColor,
}: {
  cx: number;
  cy: number;
  rotate?: number;
  scale?: number;
  sideColor: string;
  centerColor: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
      {/* Stems beneath are drawn separately */}
      <path d="M-2 16 C-26 12 -28 -22 -14 -30 C-6 -20 -2 -6 -2 16 Z" fill={sideColor} />
      <path d="M2 16 C26 12 28 -22 14 -30 C6 -20 2 -6 2 16 Z" fill={sideColor} />
      <path d="M0 18 C-16 14 -16 -24 0 -36 C16 -24 16 14 0 18 Z" fill={centerColor} />
      <path
        d="M-3 -20 Q0 -26 3 -20"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </g>
  );
}

function SunflowerHead({ cx, cy, scale = 1 }: { cx: number; cy: number; scale?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {Array.from({ length: 16 }).map((_, idx) => (
        <path
          key={`sf1-${idx}`}
          d="M0 0 C-7 -12 -6 -30 0 -38 C6 -30 7 -12 0 0 Z"
          fill={idx % 2 === 0 ? '#FACC15' : '#F59E0B'}
          transform={`rotate(${idx * 22.5})`}
        />
      ))}
      <circle cx={0} cy={0} r={14} fill="#5C3218" />
      <circle cx={0} cy={0} r={10.5} fill="#42210E" />
      {[
        [-5, -4], [0, -6], [5, -4], [-6, 2], [0, 0], [6, 2], [-3, 6], [3, 6],
      ].map(([x, y], i) => (
        <circle key={`seed-${i}`} cx={x} cy={y} r={1.1} fill="#D97706" opacity="0.85" />
      ))}
    </g>
  );
}

function SakuraHead({ cx, cy, scale = 1, rotate = 0 }: { cx: number; cy: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={`sk-${a}`}
          d="M0 0 C-9 -6 -13 -18 -5 -24 L0 -19 L5 -24 C13 -18 9 -6 0 0 Z"
          fill={a % 144 === 0 ? '#FBCFE8' : '#F9A8D4'}
          stroke="#F472B6"
          strokeWidth="0.6"
          transform={`rotate(${a})`}
        />
      ))}
      <circle cx={0} cy={0} r={3.5} fill="#F43F5E" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <g key={`st-${a}`} transform={`rotate(${a})`}>
          <line x1={0} y1={0} x2={0} y2={-7.5} stroke="#BE123C" strokeWidth="0.7" />
          <circle cx={0} cy={-8} r={1.1} fill="#FDE047" />
        </g>
      ))}
    </g>
  );
}

function DaisyHead({ cx, cy, scale = 1, rotate = 0 }: { cx: number; cy: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse
          key={`ds-${i}`}
          cx={0}
          cy={-16}
          rx={4.8}
          ry={12}
          fill={i % 2 === 0 ? '#FFFFFF' : '#FFFBEB'}
          stroke="#FDE68A"
          strokeWidth="0.55"
          transform={`rotate(${i * 30})`}
        />
      ))}
      <circle cx={0} cy={0} r={8.2} fill="#F59E0B" />
      <circle cx={-1.5} cy={-1.5} r={5.4} fill="#FACC15" />
    </g>
  );
}

function LilyHead({ cx, cy, scale = 1, rotate = 0 }: { cx: number; cy: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
      {[0, 60, 120, 180, 240, 300].map((a, i) => (
        <g key={`ll-${a}`} transform={`rotate(${a})`}>
          <path
            d="M0 0 C-10 -12 -11 -28 0 -40 C11 -28 10 -12 0 0 Z"
            fill={i % 2 === 0 ? '#FFFFFF' : '#FCE7F3'}
            stroke="#F9A8D4"
            strokeWidth="0.8"
          />
          <path
            d="M0 -4 Q0 -20 0 -30"
            stroke="#F472B6"
            strokeWidth="1.2"
            strokeOpacity="0.65"
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle cx={0} cy={0} r={3.5} fill="#FEF08A" />
      {[-30, 0, 30, 150, 210].map((a) => (
        <g key={`ls-${a}`} transform={`rotate(${a})`}>
          <line x1={0} y1={0} x2={0} y2={-16} stroke="#86EFAC" strokeWidth="1" />
          <ellipse cx={0} cy={-17} rx={2.2} ry={1.2} fill="#D97706" />
        </g>
      ))}
    </g>
  );
}

function HydrangeaFloret({ cx, cy, color, r = 11 }: { cx: number; cy: number; color: string; r?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {[0, 90, 180, 270].map((a) => (
        <ellipse
          key={`hf-${a}`}
          cx={0}
          cy={-r * 0.62}
          rx={r * 0.56}
          ry={r * 0.62}
          fill={color}
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="0.7"
          transform={`rotate(${a + 22})`}
        />
      ))}
      <circle cx={0} cy={0} r={r * 0.22} fill="#EFF6FF" />
    </g>
  );
}

export function FlowerBouquetArt({
  design,
  animated = false,
  className = 'w-64 h-64',
}: FlowerBouquetArtProps) {
  return (
    <svg
      viewBox="0 0 300 325"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {design === 'pink_roses' && (
        <>
          <FoliageCluster color="#3D7A55" light="#68A87E" />
          <g {...bloomProps(animated, 180)}>
            <RoseHead cx={102} cy={126} scale={0.95} outer="#D1125C" mid="#F51B6E" inner="#FF6EA6" center="#B10A4B" />
          </g>
          <g {...bloomProps(animated, 260)}>
            <RoseHead cx={198} cy={126} scale={0.95} outer="#D1125C" mid="#F51B6E" inner="#FF6EA6" center="#B10A4B" />
          </g>
          <g {...bloomProps(animated, 320)}>
            <RoseHead cx={128} cy={88} scale={0.92} outer="#E61E6D" mid="#FF4D94" inner="#FFA3C7" center="#C40E53" />
          </g>
          <g {...bloomProps(animated, 380)}>
            <RoseHead cx={176} cy={90} scale={0.88} outer="#FF4D94" mid="#FF80B3" inner="#FFD4E5" center="#E01763" />
          </g>
          <g {...bloomProps(animated, 460)}>
            <RoseHead cx={150} cy={138} scale={1.18} outer="#C70F55" mid="#F51B6E" inner="#FF7EB6" center="#9E0943" />
          </g>
          <g {...bloomProps(animated, 540)}>
            <RoseHead cx={106} cy={166} scale={0.78} outer="#FF5C9E" mid="#FF99C2" inner="#FFE0EC" center="#D1125C" />
          </g>
          <g {...bloomProps(animated, 600)}>
            <RoseHead cx={194} cy={166} scale={0.78} outer="#FF5C9E" mid="#FF99C2" inner="#FFE0EC" center="#D1125C" />
          </g>
          <BouquetPaperWrap
            backColor="#FFD4E5"
            frontColor="#FFF5F9"
            trimColor="#FF8FB8"
            ribbonColor="#F51B6E"
            ribbonLight="#FF6EA6"
            animated={animated}
          />
        </>
      )}

      {design === 'tulips' && (
        <>
          <FoliageCluster color="#4A8B66" light="#73B38D" />
          <g stroke="#3F7D58" strokeWidth="5.5" strokeLinecap="round">
            <path d="M150 228 Q144 166 150 96" />
            <path d="M150 228 Q122 174 102 114" />
            <path d="M150 228 Q178 174 198 114" />
            <path d="M150 228 Q102 186 78 148" />
            <path d="M150 228 Q198 186 222 148" />
          </g>
          <g {...bloomProps(animated, 200)}>
            <TulipHead cx={102} cy={104} rotate={-22} scale={0.96} sideColor="#F472B6" centerColor="#FBCFE8" />
          </g>
          <g {...bloomProps(animated, 280)}>
            <TulipHead cx={198} cy={104} rotate={22} scale={0.96} sideColor="#FB7185" centerColor="#FECDD3" />
          </g>
          <g {...bloomProps(animated, 360)}>
            <TulipHead cx={78} cy={138} rotate={-36} scale={0.86} sideColor="#EC4899" centerColor="#F9A8D4" />
          </g>
          <g {...bloomProps(animated, 440)}>
            <TulipHead cx={222} cy={138} rotate={36} scale={0.86} sideColor="#F43F5E" centerColor="#FDA4AF" />
          </g>
          <g {...bloomProps(animated, 520)}>
            <TulipHead cx={150} cy={88} rotate={0} scale={1.12} sideColor="#F51B6E" centerColor="#FF99C2" />
          </g>
          <BouquetPaperWrap
            backColor="#FCE7F3"
            frontColor="#FFFDF9"
            trimColor="#F9A8D4"
            ribbonColor="#EC487F"
            ribbonLight="#F48FB1"
            animated={animated}
          />
        </>
      )}

      {design === 'sunflowers' && (
        <>
          <FoliageCluster color="#3E7647" light="#659B69" />
          <g {...bloomProps(animated, 220)}>
            <SunflowerHead cx={102} cy={126} scale={0.86} />
          </g>
          <g {...bloomProps(animated, 300)}>
            <SunflowerHead cx={198} cy={126} scale={0.86} />
          </g>
          <g {...bloomProps(animated, 390)}>
            <SunflowerHead cx={150} cy={106} scale={1.14} />
          </g>
          <g {...bloomProps(animated, 480)}>
            <SunflowerHead cx={126} cy={164} scale={0.72} />
          </g>
          <g {...bloomProps(animated, 540)}>
            <SunflowerHead cx={176} cy={162} scale={0.72} />
          </g>
          <BouquetPaperWrap
            backColor="#FDE68A"
            frontColor="#FFFBEB"
            trimColor="#F59E0B"
            ribbonColor="#B45309"
            ribbonLight="#D97706"
            animated={animated}
          />
        </>
      )}

      {design === 'cherry_blossom' && (
        <>
          {/* Graceful dark cherry branch arcs */}
          <g stroke="#6D4347" strokeWidth="6" strokeLinecap="round" fill="none">
            <path d="M150 264 Q146 186 116 116 Q98 76 74 56" />
            <path d="M148 214 Q166 154 206 106 Q226 84 242 66" />
            <path d="M132 152 Q162 126 176 78" strokeWidth="4" />
            <path d="M126 164 Q88 158 58 134" strokeWidth="3.8" />
          </g>
          <g {...bloomProps(animated, 160)}><SakuraHead cx={78} cy={62} scale={0.95} rotate={-12} /></g>
          <g {...bloomProps(animated, 230)}><SakuraHead cx={112} cy={92} scale={1.08} rotate={14} /></g>
          <g {...bloomProps(animated, 300)}><SakuraHead cx={172} cy={76} scale={1.02} rotate={8} /></g>
          <g {...bloomProps(animated, 370)}><SakuraHead cx={226} cy={78} scale={0.9} rotate={24} /></g>
          <g {...bloomProps(animated, 440)}><SakuraHead cx={196} cy={126} scale={1.12} rotate={-10} /></g>
          <g {...bloomProps(animated, 500)}><SakuraHead cx={74} cy={136} scale={0.94} rotate={20} /></g>
          <g {...bloomProps(animated, 560)}><SakuraHead cx={142} cy={140} scale={1.18} rotate={4} /></g>
          <g {...bloomProps(animated, 620)}><SakuraHead cx={106} cy={166} scale={0.85} rotate={-16} /></g>
          <g {...bloomProps(animated, 670)}><SakuraHead cx={182} cy={166} scale={0.82} rotate={12} /></g>
          <BouquetPaperWrap
            backColor="#FCE7F3"
            frontColor="#FFF7FA"
            trimColor="#F9A8D4"
            ribbonColor="#E15E96"
            ribbonLight="#F9A8D4"
            animated={animated}
          />
        </>
      )}

      {design === 'lavender' && (
        <>
          <FoliageCluster color="#5D8067" light="#86AB8F" />
          {[
            { d: 'M150 236 Q146 154 150 68', x: 150, y: 72, r: 0, s: 1 },
            { d: 'M150 236 Q128 164 114 82', x: 114, y: 86, r: -14, s: 0.96 },
            { d: 'M150 236 Q172 164 186 82', x: 186, y: 86, r: 14, s: 0.96 },
            { d: 'M150 236 Q104 172 82 108', x: 82, y: 112, r: -26, s: 0.9 },
            { d: 'M150 236 Q196 172 218 108', x: 218, y: 112, r: 26, s: 0.9 },
            { d: 'M150 236 Q134 174 130 96', x: 130, y: 98, r: -7, s: 0.92 },
            { d: 'M150 236 Q166 174 170 96', x: 170, y: 98, r: 7, s: 0.92 },
          ].map((stem, i) => (
            <g key={`lav-${i}`}>
              <path d={stem.d} stroke="#63876A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <g {...bloomProps(animated, 160 + i * 75)}>
                <g transform={`translate(${stem.x}, ${stem.y}) rotate(${stem.r}) scale(${stem.s})`}>
                  {[0, 12, 24, 36, 48, 60, 72].map((dy, j) => (
                    <g key={`bud-${j}`}>
                      <ellipse cx={-5.5} cy={dy} rx={5.2} ry={6.8} fill={j < 2 ? '#C4B5FD' : '#8B5CF6'} transform={`rotate(-22 -5.5 ${dy})`} />
                      <ellipse cx={5.5} cy={dy + 2} rx={5.2} ry={6.8} fill={j < 2 ? '#DDD6FE' : '#A78BFA'} transform={`rotate(22 5.5 ${dy + 2})`} />
                      <ellipse cx={0} cy={dy - 4} rx={4.5} ry={6} fill={j === 0 ? '#EDE9FE' : '#7C3AED'} />
                    </g>
                  ))}
                </g>
              </g>
            </g>
          ))}
          <BouquetPaperWrap
            backColor="#EDE9FE"
            frontColor="#FAF8FF"
            trimColor="#C4B5FD"
            ribbonColor="#7C5AC2"
            ribbonLight="#A78BFA"
            animated={animated}
          />
        </>
      )}

      {design === 'peonies' && (
        <>
          <FoliageCluster color="#427B58" light="#6DA581" />
          <g {...bloomProps(animated, 190)}>
            <PeonyHead cx={102} cy={126} scale={0.96} outer="#F48FB1" mid="#F8BBD0" inner="#FCE4EC" />
          </g>
          <g {...bloomProps(animated, 280)}>
            <PeonyHead cx={198} cy={126} scale={0.96} outer="#EC407A" mid="#F48FB1" inner="#F8BBD0" />
          </g>
          <g {...bloomProps(animated, 360)}>
            <PeonyHead cx={136} cy={88} scale={0.92} outer="#F8BBD0" mid="#FCE4EC" inner="#FFFFFF" />
          </g>
          <g {...bloomProps(animated, 450)}>
            <PeonyHead cx={176} cy={92} scale={0.84} outer="#F06292" mid="#F8BBD0" inner="#FCE4EC" />
          </g>
          <g {...bloomProps(animated, 530)}>
            <PeonyHead cx={150} cy={146} scale={1.18} outer="#E91E63" mid="#F48FB1" inner="#FCE4EC" />
          </g>
          <BouquetPaperWrap
            backColor="#FCE4EC"
            frontColor="#FFF8FA"
            trimColor="#F48FB1"
            ribbonColor="#DF3B76"
            ribbonLight="#F48FB1"
            animated={animated}
          />
        </>
      )}

      {design === 'daisies' && (
        <>
          <FoliageCluster color="#4D8A5E" light="#76B586" />
          <g {...bloomProps(animated, 180)}><DaisyHead cx={108} cy={104} scale={0.95} rotate={-10} /></g>
          <g {...bloomProps(animated, 250)}><DaisyHead cx={192} cy={106} scale={0.92} rotate={12} /></g>
          <g {...bloomProps(animated, 320)}><DaisyHead cx={80} cy={146} scale={0.82} rotate={-22} /></g>
          <g {...bloomProps(animated, 390)}><DaisyHead cx={220} cy={146} scale={0.82} rotate={20} /></g>
          <g {...bloomProps(animated, 460)}><DaisyHead cx={150} cy={92} scale={1.08} rotate={4} /></g>
          <g {...bloomProps(animated, 530)}><DaisyHead cx={130} cy={150} scale={1.02} rotate={-6} /></g>
          <g {...bloomProps(animated, 600)}><DaisyHead cx={176} cy={152} scale={0.96} rotate={16} /></g>
          <BouquetPaperWrap
            backColor="#FEF9C3"
            frontColor="#FFFEF7"
            trimColor="#FACC15"
            ribbonColor="#CA8A04"
            ribbonLight="#FDE047"
            animated={animated}
          />
        </>
      )}

      {design === 'lilies' && (
        <>
          <FoliageCluster color="#3D7858" light="#68A482" />
          <g {...bloomProps(animated, 200)}><LilyHead cx={100} cy={126} scale={0.92} rotate={-18} /></g>
          <g {...bloomProps(animated, 300)}><LilyHead cx={200} cy={126} scale={0.92} rotate={18} /></g>
          <g {...bloomProps(animated, 400)}><LilyHead cx={150} cy={92} scale={1.08} rotate={0} /></g>
          <g {...bloomProps(animated, 500)}><LilyHead cx={142} cy={156} scale={0.96} rotate={12} /></g>
          <g {...bloomProps(animated, 580)}><LilyHead cx={182} cy={166} scale={0.76} rotate={-14} /></g>
          <BouquetPaperWrap
            backColor="#FCE7F3"
            frontColor="#FFFFFF"
            trimColor="#F9A8D4"
            ribbonColor="#DB2777"
            ribbonLight="#F472B6"
            animated={animated}
          />
        </>
      )}

      {design === 'baby_breath' && (
        <>
          <FoliageCluster color="#6D9878" light="#94BC9E" />
          <g stroke="#7DA586" strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M150 232 Q128 164 90 104" />
            <path d="M150 232 Q150 154 150 74" />
            <path d="M150 232 Q172 164 210 104" />
            <path d="M138 176 Q104 150 68 140" />
            <path d="M162 176 Q196 150 232 140" />
          </g>
          {[
            [150, 74], [134, 86], [166, 86], [116, 94], [184, 94],
            [92, 108], [208, 108], [148, 108], [124, 118], [176, 118],
            [72, 138], [228, 138], [104, 138], [196, 138], [150, 136],
            [86, 160], [214, 160], [118, 160], [182, 160], [138, 158],
            [164, 158], [100, 122], [200, 122], [128, 70], [172, 70],
            [62, 122], [238, 122], [152, 174], [120, 180], [180, 180],
          ].map(([x, y], i) => (
            <g key={`bb-${i}`} {...bloomProps(animated, 120 + (i % 10) * 58)}>
              <g transform={`translate(${x}, ${y})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <circle
                    key={`bp-${a}`}
                    cx={Math.cos((a * Math.PI) / 180) * 5.2}
                    cy={Math.sin((a * Math.PI) / 180) * 5.2}
                    r={4.2}
                    fill={i % 3 === 0 ? '#FCE7F3' : '#FFFFFF'}
                    stroke="#F9C4D8"
                    strokeWidth="0.6"
                  />
                ))}
                <circle cx={0} cy={0} r={2.2} fill="#FDE68A" />
              </g>
            </g>
          ))}
          <BouquetPaperWrap
            backColor="#FCE7F3"
            frontColor="#FFFDFD"
            trimColor="#F9C4D8"
            ribbonColor="#E06D97"
            ribbonLight="#F9A8D4"
            animated={animated}
          />
        </>
      )}

      {design === 'hydrangea' && (
        <>
          <FoliageCluster color="#447A5E" light="#6DA485" />
          {[
            [150, 96, '#93C5FD', 15],
            [116, 108, '#BFDBFE', 14],
            [184, 108, '#A5B4FC', 14],
            [92, 134, '#93C5FD', 14],
            [208, 134, '#60A5FA', 14],
            [132, 132, '#C7D2FE', 15],
            [168, 132, '#60A5FA', 15],
            [150, 152, '#93C5FD', 16],
            [106, 160, '#60A5FA', 14],
            [194, 160, '#A5B4FC', 14],
            [134, 174, '#BFDBFE', 13],
            [166, 174, '#93C5FD', 13],
            [150, 120, '#DBEAFE', 15],
            [128, 84, '#60A5FA', 12],
            [172, 84, '#93C5FD', 12],
          ].map(([cx, cy, color, r], idx) => (
            <g key={`hy-${idx}`} {...bloomProps(animated, 140 + (idx % 8) * 65)}>
              <HydrangeaFloret cx={cx as number} cy={cy as number} color={color as string} r={r as number} />
            </g>
          ))}
          <BouquetPaperWrap
            backColor="#DBEAFE"
            frontColor="#F8FAFF"
            trimColor="#93C5FD"
            ribbonColor="#4F7FD9"
            ribbonLight="#93C5FD"
            animated={animated}
          />
        </>
      )}
    </svg>
  );
}
