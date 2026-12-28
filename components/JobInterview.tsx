'use client';

import JobAnswer, { type JobAnswerProps } from './JobAnswer';

export default function JobInterview(props: JobAnswerProps) {
  return (
    <JobAnswer {...props} kind="questions">
      {(questions) => (
        <section>
          <h2>{props.t.questions}</h2>
          <ol className="job-questions">
            {questions.map((q) => (
              <li key={q.question}><details><summary>{q.question}</summary><p>{q.hint}</p></details></li>
            ))}
          </ol>
        </section>
      )}
    </JobAnswer>
  );
}
