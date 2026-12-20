import type { useAlbum } from "./Photos";
import { writeAlbum } from "../repositories/photos";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { useTimer } from "../timer/TimerContext";
import { TimerDial } from "./TimerDial";
import { Play, Pause, Square } from "lucide-react";
import { toast } from "sonner";
import { computeElapsedSecondsFromTimerState } from "../utils/recordDuration";

export type TimerSectionProps = {
  album?: ReturnType<typeof useAlbum>;
  memo?: string;
  selectedBookId?: string;
  bookMemo?: string;
  tagIds?: string[];
  onClearInputs?: () => void;
};

export function TimerSection({
  album,
  memo = "",
  selectedBookId = "",
  bookMemo = "",
  tagIds = [],
  onClearInputs,
}: TimerSectionProps) {
  const { addRecord, addBookMemo } = useApp();
  const { timerState, startTimer, pauseTimer, resetTimer } = useTimer();
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const stopInFlightRef = useRef(false);
  const startTimeoutRef = useRef<number | null>(null);
  const measurementStartMsRef = useRef<number | null>(null);
  const pauseStartedMsRef = useRef<number | null>(null);
  const pauseIntervalsMsRef = useRef<Array<{ startMs: number; endMs: number }>>(
    []
  );

  useEffect(() => {
    return () => {
      if (startTimeoutRef.current !== null) {
        window.clearTimeout(startTimeoutRef.current);
        startTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    // Reset cached start time when timer is fully reset.
    if (
      !timerState.isRunning &&
      timerState.startTime === null &&
      timerState.elapsedTime === 0 &&
      timerState.pausedTime === 0
    ) {
      measurementStartMsRef.current = null;
      pauseStartedMsRef.current = null;
      pauseIntervalsMsRef.current = [];
    }
  }, [
    timerState.elapsedTime,
    timerState.isRunning,
    timerState.pausedTime,
    timerState.startTime,
  ]);

  useEffect(() => {
    // Capture the first "measurement started" timestamp once per run.
    // Keep it stable across pause/resume so the caption doesn't drift.
    if (measurementStartMsRef.current !== null) return;
    if (!timerState.isRunning && timerState.elapsedTime <= 0) return;
    measurementStartMsRef.current = Date.now() - timerState.elapsedTime * 1000;
  }, [timerState.elapsedTime, timerState.isRunning]);

  const handleStop = async () => {
    if (stopInFlightRef.current) return;
    const now = new Date();
    const duration = Math.floor(
      computeElapsedSecondsFromTimerState(
        timerState.pausedTime,
        timerState.startTime,
        now.getTime()
      )
    );
    if (duration <= 0) return;

    stopInFlightRef.current = true;
    setIsStopping(true);
    pauseTimer();

    // Snapshot inputs before any UI updates (e.g. clearing form fields).
    const memoSnapshot = memo;
    const selectedBookIdSnapshot = selectedBookId;
    const bookMemoSnapshot = bookMemo;
    const tagIdsSnapshot = tagIds;
    const startMs =
      measurementStartMsRef.current ?? now.getTime() - duration * 1000;
    const pauseIntervalsSnapshot = pauseIntervalsMsRef.current
      .filter((i) => i.endMs > i.startMs)
      .map((i) => ({
        startTime: new Date(i.startMs).toISOString(),
        endTime: new Date(i.endMs).toISOString(),
      }));
    const startTime = new Date(startMs).toISOString();
    const endTime = now.toISOString();

    // Unlock UI immediately after stopping, so the user can start the next
    // measurement even if the network save is slow.
    const photos = album?.photos ?? [];
    const recordId = photos.length ? crypto.randomUUID() : undefined;
    if (album && recordId) {
      try {
        await writeAlbum(album.uid, recordId, photos, true);
        album.clear();
      } catch {
        setIsStopping(false);
        stopInFlightRef.current = false;
        toast.error("写真の保存に失敗しました。空き容量をご確認ください");
        return;
      }
    }
    resetTimer();
    measurementStartMsRef.current = null;
    pauseStartedMsRef.current = null;
    pauseIntervalsMsRef.current = [];
    onClearInputs?.();
    setIsStopping(false);

    // Firestore write acknowledgements can be delayed on poor networks.

    let bookMemoId: string | undefined;
    const saveRecord = async () => {
      const trimmedBookMemo = bookMemoSnapshot.trim();
      bookMemoId ??=
        trimmedBookMemo && selectedBookIdSnapshot
          ? await addBookMemo(selectedBookIdSnapshot, trimmedBookMemo)
          : undefined;
      const recordBookMemo =
        trimmedBookMemo && !selectedBookIdSnapshot
          ? trimmedBookMemo
          : undefined;

      await addRecord(
        {
          duration,
          memo: memoSnapshot,
          startTime,
          endTime,
          ...(pauseIntervalsSnapshot.length
            ? { pauseIntervals: pauseIntervalsSnapshot }
            : {}),
          ...(selectedBookIdSnapshot ? { bookId: selectedBookIdSnapshot } : {}),
          ...(bookMemoId ? { bookMemoId } : {}),
          ...(recordBookMemo ? { bookMemo: recordBookMemo } : {}),
          ...(tagIdsSnapshot.length ? { tagIds: tagIdsSnapshot } : {}),
        },
        recordId
      );
    };

    const persist = () => {
      void saveRecord()
        .then(() => toast.success("計測結果を保存しました"))
        .catch((err) => {
          console.error(err);
          toast.error("計測結果の保存に失敗しました", {
            duration: Infinity,
            action: { label: "再試行", onClick: persist },
          });
        });
    };
    persist();
    stopInFlightRef.current = false;
  };

  const handleStart = () => {
    if (isStarting) return;
    setIsStarting(true);
    startTimeoutRef.current = window.setTimeout(() => {
      const nowMs = Date.now();
      const isNewRun =
        timerState.elapsedTime <= 0 && timerState.pausedTime <= 0;
      if (isNewRun) {
        measurementStartMsRef.current = nowMs;
        pauseIntervalsMsRef.current = [];
        pauseStartedMsRef.current = null;
      } else if (measurementStartMsRef.current === null) {
        // Fallback for restored timer state where in-memory ref is empty.
        measurementStartMsRef.current = nowMs - timerState.elapsedTime * 1000;
      }

      if (
        pauseStartedMsRef.current != null &&
        nowMs > pauseStartedMsRef.current
      ) {
        pauseIntervalsMsRef.current = [
          ...pauseIntervalsMsRef.current,
          { startMs: pauseStartedMsRef.current, endMs: nowMs },
        ];
        pauseStartedMsRef.current = null;
      }

      startTimer();
      setIsStarting(false);
      startTimeoutRef.current = null;
    }, 120);
  };

  const handlePause = () => {
    if (!timerState.isRunning) return;
    pauseStartedMsRef.current = Date.now();
    pauseTimer();
  };

  const isRunningUi = timerState.isRunning || isStopping;
  return (
    <section className="reading-timer pt-[30px]">
      <TimerDial
        elapsed={timerState.elapsedTime}
        running={isRunningUi}
        startedAt={
          measurementStartMsRef.current ??
          Date.now() - timerState.elapsedTime * 1000
        }
      />
      <div className="flex gap-3 text-[17px]">
        <button
          className={`raised text-[17px] h-[58px] flex-1 ${isRunningUi || timerState.elapsedTime > 0 ? "font-medium" : "font-normal"}`}
          type="button"
          disabled={isStarting || isStopping}
          onClick={isRunningUi ? handlePause : handleStart}
        >
          {isRunningUi ? (
            <Pause size={22} color="var(--blue)" />
          ) : (
            <Play size={22} color="var(--blue)" />
          )}
          {isRunningUi
            ? "一時停止"
            : timerState.elapsedTime > 0
            ? "計測再開"
            : "計測開始"}
        </button>
        {isRunningUi && (
          <button
            className="raised text-[17px] font-medium h-[58px] flex-[1.04] text-white"
            style={{ background: "#5b83a5" }}
            type="button"
            disabled={isStopping || album?.busy}
            onClick={handleStop}
          >
            <Square size={20} />
            計測終了
          </button>
        )}
      </div>
    </section>
  );
}
