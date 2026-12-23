import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { summarize, validate } from "../meeting/summarize";
import type { Meeting } from "../meeting/model";
import { Report } from "../report/Report";
import { TranscriptEditor } from "../editor/TranscriptEditor";
import { useHistory } from "../history/useHistory";
import { HistoryDrawer } from "../history/HistoryDrawer";

export function App() {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [editing, setEditing] = useState(true);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const history = useHistory();
  const [privateMode, setPrivate] = useState(false);
  const mutation = useMutation({
    mutationFn: summarize,
    retry: false,
    networkMode: "always",
    onSuccess: (result) => {
      if (!privateMode) void history.refresh(result);
      setMeeting(result);
      setEditing(false);
      window.scrollTo(0, 0);
    },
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
      <header>
        <div className="shell row">
          <div className="brand">
            briefly<i>.</i>
          </div>
          <HistoryDrawer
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
          <div className="grow" />
          <button
            className="primary"
            disabled={mutation.isPending}
            onClick={start}
          >
            ＋ Новая встреча
          </button>
        </div>
      </header>
      <main className="shell">
        {history.warning && (
          <p role="status" className="notice">
            {history.warning}
          </p>
        )}
        {meeting && !editing ? (
          <Report
            key={meeting.id}
            meeting={meeting}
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
