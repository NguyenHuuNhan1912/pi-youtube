"use client";

import { useLocale, useTranslations } from "next-intl";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { cn } from "cn";
import { CloseIcon, HistoryIcon, MicIcon, SearchIcon } from "@/components/icons";
import { useRouter } from "@/i18n/navigation";
import { useSearchSuggestions } from "@/hooks/use-search-suggestions";
import { fold } from "@/lib/suggestions";
import { useSearchHistoryStore } from "@/stores/search-history.store";
import { useVoiceSearch } from "./use-voice-search";

/** Like most search boxes: what was typed stays light, what the suggestion adds is bold. */
function Completion({ text, typed }: { text: string; typed: string }) {
  const start = typed.trim().normalize("NFC");
  if (!start || !fold(text).startsWith(fold(start))) return text;
  return (
    <>
      {text.slice(0, start.length)}
      <b className="font-semibold">{text.slice(start.length)}</b>
    </>
  );
}

export function SearchBox({
  initialQuery = "",
  onDone,
  topic,
  placeholder,
}: {
  initialQuery?: string;
  onDone?: () => void;
  /** Limits the search to music. */
  topic?: "music";
  placeholder?: string;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const addEntry = useSearchHistoryStore((state) => state.add);
  const removeEntry = useSearchHistoryStore((state) => state.remove);
  const suggestions = useSearchSuggestions(value, open);
  const expanded = suggestions.length > 0;

  function submit(raw: string) {
    const query = raw.trim();
    if (!query) return;
    setValue(query);
    setOpen(false);
    setActiveIndex(-1);
    addEntry(query);
    inputRef.current?.blur();
    onDone?.();
    router.push({ pathname: "/search", query: { q: query, ...(topic && { topic }) } });
  }

  const voice = useVoiceSearch(locale, submit);

  function onKeyDown(event: KeyboardEvent) {
    // While an IME is composing (vi, ja, ko, zh) these keys belong to it.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape") {
      if (expanded) setOpen(false);
      else onDone?.();
      setActiveIndex(-1);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!expanded) {
        setOpen(true);
        return;
      }
      // Position -1 is the input itself, so the cycle has one extra stop.
      const stops = suggestions.length + 1;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => ((index + 1 + step + stops) % stops) - 1);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      submit(suggestions[activeIndex].text);
    }
  }

  return (
    <form
      role="search"
      className="relative w-full max-w-xl"
      onSubmit={(event) => {
        event.preventDefault();
        submit(value);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="flex h-10 items-center rounded-full bg-hover pr-1 pl-4 transition-shadow duration-150 focus-within:bg-surface-elevated focus-within:ring-2 focus-within:ring-primary">
        <input
          ref={inputRef}
          name="q"
          type="text"
          role="combobox"
          enterKeyHint="search"
          autoComplete="off"
          aria-label={t("label")}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          placeholder={voice.listening ? t("listening") : (placeholder ?? t("placeholder"))}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        {value && (
          <button
            type="button"
            aria-label={t("clear")}
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <CloseIcon />
          </button>
        )}
        {voice.supported && (
          <button
            type="button"
            aria-label={t("voice")}
            aria-pressed={voice.listening}
            onClick={voice.toggle}
            className={cn(
              "grid size-8 place-items-center rounded-full",
              voice.listening
                ? "animate-pulse bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <MicIcon />
          </button>
        )}
        <button
          type="submit"
          aria-label={t("submit")}
          className="grid size-8 place-items-center rounded-full text-foreground hover:text-primary-text"
        >
          <SearchIcon />
        </button>
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label={t("suggestions")}
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-20 mt-2 animate-in overflow-hidden rounded-xl border bg-popover p-1.5 shadow-lg duration-150 fade-in-0 slide-in-from-top-1"
      >
        {suggestions.map(({ text, fromHistory }, index) => (
          <li
            key={text}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // Keeps focus in the input so the click lands before blur closes the list.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => submit(text)}
            className={cn(
              "flex h-10 cursor-pointer items-center gap-3 rounded-lg pr-1 pl-3 text-sm hover:bg-hover",
              index === activeIndex && "bg-hover",
            )}
          >
            {fromHistory ? (
              <HistoryIcon className="text-muted-foreground" />
            ) : (
              <SearchIcon className="text-muted-foreground" />
            )}
            <span className="flex-1 truncate">
              <Completion text={text} typed={value} />
            </span>
            {fromHistory && <button
              type="button"
              tabIndex={-1}
              aria-label={t("removeEntry", { query: text })}
              onClick={(event) => {
                event.stopPropagation();
                removeEntry(text);
                setActiveIndex(-1);
              }}
              className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <CloseIcon />
            </button>}
          </li>
        ))}
      </ul>
    </form>
  );
}
