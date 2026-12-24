import { useState } from "react";
import { Header } from "@/components/Header";
import { MeetingReport } from "@/components/MeetingReport";
import { TranscriptEditor } from "@/components/TranscriptEditor";
import { useMeetingHistory } from "@/hooks/useMeetingHistory";
import { useSummarize } from "@/hooks/useSummarize";
import type { Meeting } from "@/models/meeting";
import { validate } from "@/utils/validation";

export function App() {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [editing, setEditing] = useState(true);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const history = useMeetingHistory();
  const [privateMode, setPrivate] = useState(false);
  const mutation = useSummarize((result) => {
    if (!privateMode) void history.refresh(result);
    setMeeting(result);
    setEditing(false);
    window.scrollTo(0, 0);
  });
  function change(text: string) {
    setValue(text);
    setError("");
    mutation.reset();
  }
  function start() {
    setPrivate(false);
    setMeeting(null);
    setEditing(true);
    change("");
  }
  function submit() {
    if (mutation.isPending) return;
    const issue = validate(value);
    if (issue) setError(issue);
    else mutation.mutate(value);
  }
  return (
    <>
      <Header
        history={history}
        current={meeting?.id}
        disabled={mutation.isPending}
        reset={start}
        open={(meeting) => {
          setMeeting(meeting);
          setPrivate(false);
          setEditing(false);
          change("");
        }}
      />
      <main className="shell">
        {history.warning && (
          <p role="status" className="notice">
            {history.warning}
          </p>
        )}
        {meeting && !editing ? (
          <MeetingReport
            key={meeting.id}
            meeting={meeting}
            rename={async (title) => {
              const updated = { ...meeting, title };
              if (!privateMode && !(await history.refresh(updated)))
                return false;
              setMeeting((current) =>
                current?.id === meeting.id ? updated : current,
              );
              return true;
            }}
            edit={() => {
              change(meeting.text);
              setEditing(true);
            }}
          />
        ) : (
          <TranscriptEditor
            value={value}
            error={error || mutation.error?.message}
            pending={mutation.isPending}
            failed={mutation.isError}
            privateMode={privateMode}
            setPrivate={setPrivate}
            change={change}
            submit={submit}
            onBack={meeting ? () => setEditing(false) : undefined}
          />
        )}
      </main>
    </>
  );
}
