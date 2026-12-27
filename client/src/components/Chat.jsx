import { useEffect, useRef, useState } from "react";
import {
  Apple,
  CalendarCheck,
  Scissors,
  HeartPulse,
  Send,
  Sparkles,
  LoaderCircle,
} from "lucide-react";
export function Starters({ pet, onPick }) {
  const prompts = [
    [Apple, "Which foods should I avoid for " + pet.name + "?"],
    [CalendarCheck, "Which vaccinations or checkups are a priority?"],
    [Scissors, "How should I groom " + pet.name + "?"],
    [HeartPulse, "Review " + pet.name + "’s daily care routine."],
  ];
  return (
    <div className="grid sm:grid-cols-2 gap-3 w-full">
      {prompts.map(([Icon, text]) => (
        <button
          className="flex gap-3 items-center rounded-2xl border border-stone-200 bg-white text-left text-sm font-medium p-4 hover:border-brand hover:bg-teal-50 transition"
          key={text}
          onClick={() => onPick(text)}
        >
          <Icon className="text-brand shrink-0" size={20} />
          {text}
        </button>
      ))}
    </div>
  );
}
function Formatted({ content }) {
  return content.split("\n").map((line, i) => {
    const bullet = /^\s*[-*] +/.test(line);
    return (
      <div key={i} className={bullet ? "flex gap-2" : "min-h-2"}>
        {bullet && <span>•</span>}
        <span>
          {line
            .replace(/^\s*[-*] +/, "")
            .split(/(\*\*[^*]+\*\*)/g)
            .map((part, j) =>
              j % 2 ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
            )}
        </span>
      </div>
    );
  });
}
export default function Chat({ pet, messages, pending, send, initial }) {
  const [draft, setDraft] = useState(initial || "");
  const stream = useRef(),
    input = useRef();
  useEffect(() => {
    const el = stream.current;
    el.scrollTop = messages.length || pending ? el.scrollHeight : 0;
  }, [messages, pending]);
  function submit() {
    if (!draft.trim() || pending) return;
    const value = draft.trim();
    setDraft("");
    send(value).then((ok) => {
      if (!ok) setDraft(value);
      input.current?.focus();
    });
  }
  return (
    <section className="panel flex flex-col min-w-0 h-[clamp(530px,73dvh,780px)]">
      <div className="flex items-center gap-3 p-5 border-b border-stone-200">
        <span className="tile">
          <Sparkles size={21} />
        </span>
        <h3>Chat about {pet.name}</h3>
      </div>
      <div
        ref={stream}
        role="log"
        aria-label="Messages"
        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#fcfbf9]"
      >
        {!messages.length && !pending && (
          <div className="flex flex-col items-center justify-center min-h-full text-center max-w-xl mx-auto gap-5">
            <div>
              <h3>What would you like to know about {pet.name}?</h3>
              <p>Choose a question or write your own.</p>
            </div>
            <Starters pet={pet} onPick={send} />
          </div>
        )}
        {messages.map((m) =>
          m.role === "user" ? (
            <div
              key={m._id}
              className="w-fit ml-auto bg-brand text-white px-4 py-3 rounded-2xl rounded-br-sm max-w-[85%] whitespace-pre-wrap"
            >
              {m.content}
            </div>
          ) : (
            <div
              key={m._id}
              className="panel p-4 sm:p-5 max-w-[96%] text-sm leading-6 space-y-1"
            >
              <small className="mb-2 font-semibold">
                {m.usedFallback ? "Local Demo Mode" : "Live AI"} · {m.category}
              </small>
              <Formatted content={m.content} />
            </div>
          ),
        )}
        {pending && (
          <>
            <div className="w-fit ml-auto bg-brand text-white px-4 py-3 rounded-2xl max-w-[85%]">
              {pending}
            </div>
            <p className="flex items-center gap-2">
              <LoaderCircle className="animate-spin" size={17} />
              Checking {pet.name}’s records…
            </p>
          </>
        )}
      </div>
      <form
        className="border-t border-stone-200 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-3 items-center">
          <textarea
            ref={input}
            rows={2}
            aria-label="Message"
            maxLength={1000}
            disabled={!!pending}
            style={{ margin: 0, resize: "none" }}
            placeholder={"Ask about " + pet.name + "…"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <button
            className="btn small"
            aria-label="Send message"
            disabled={!!pending || !draft.trim()}
          >
            <Send size={20} />
          </button>
        </div>
        <small className="text-center mt-2">
          PlawPlus AI provides general pet care guidance and is not a substitute
          for veterinary advice.
        </small>
      </form>
    </section>
  );
}
