import { formatDurationHmsParts } from "../utils/format";

export function TimerDial({
  elapsed,
  running,
  startedAt,
}: {
  elapsed: number;
  running: boolean;
  startedAt: number | null;
}) {
  const { hhmm, ss } = formatDurationHmsParts(elapsed);
  const active = running || elapsed > 0;
  const status = running ? "計測中" : "一時停止中";
  return (
    <div className="relative mx-auto mb-[38px] aspect-square w-full max-w-[312px] rounded-full bg-[#e0e5ec] shadow-[var(--dial-shadow)]">
      <div className="absolute inset-[4.49%] rounded-full bg-[#e6ebf1] shadow-[var(--shadow-neumorphism-inset)]" />
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full"
        viewBox="0 0 312 312"
      >
        {Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0;
          return (
            <g key={i} transform={`rotate(${i * 6} 156 156)`}>
              {i === Number(ss) ? (
                <circle cx="156" cy="31" r="3" fill="var(--blue)" />
              ) : (
                <line
                  x1="156"
                  x2="156"
                  y1={major ? 27 : 29}
                  y2={major ? 35.5 : 32.6}
                  stroke={
                    i < Number(ss)
                      ? "var(--blue)"
                      : major
                      ? "#9eb0c4"
                      : "#c4cfdb"
                  }
                  strokeWidth={major ? 2.5 : 1.4}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 text-center" role="timer">
        {active && (
          <div className="absolute top-[25%] w-full text-sm font-medium tracking-widest">
            {status}
          </div>
        )}
        <div className="digits absolute top-[49%] -translate-y-1/2 w-full text-[min(18.33vw,72px)]">
          {hhmm}
        </div>
        {active && (
          <>
            <div className="digits absolute top-[60.6%] w-full text-[22px]">
              {ss}
            </div>
            {startedAt !== null && (
              <div className="absolute top-[71%] w-full text-[13px] text-[var(--caption)]">
                {new Date(startedAt).toLocaleTimeString("ja-JP", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: false,
                })}{" "}
                開始
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
