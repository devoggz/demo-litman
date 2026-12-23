"use client";

export default function ConfirmButton({ question }: { question: string }) {
  return (
    <button
      className="font-semibold text-red"
      type="submit"
      onClick={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      Delete
    </button>
  );
}
