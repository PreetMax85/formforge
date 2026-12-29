'use client';

import { QUESTION_GROUPS, type QuestionType } from '~/lib/builder/questions';

/** All question types, grouped Text, Choice and Other, with a hint each. */
export default function TypePicker({ onPick }: { onPick: (type: QuestionType) => void }) {
  return (
    <div className="grid gap-4 text-left sm:grid-cols-3">
      {QUESTION_GROUPS.map((group) => (
        <div key={group.title} role="group" aria-label={`${group.title} questions`}>
          <p className="ff-muted mb-1.5 px-2 text-xs font-semibold">{group.title}</p>
          {group.kinds.map(({ type, label, hint, icon: Icon }) => (
            <button key={type} type="button" onClick={() => onPick(type)} className="ff-pick">
              <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                <span className="block text-sm font-medium">{label}</span>
                <span className="ff-muted block text-xs leading-4">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
