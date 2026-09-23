import React from 'react';
import { CorrectionFeedback } from '../../types/assessment';
import { FeedbackTooltip } from './FeedbackTooltip';

interface AnnotatedUserMessageProps {
  text: string;
  feedback?: CorrectionFeedback[];
}

interface TextSpan {
  text: string;
  feedback?: CorrectionFeedback;
}

export const AnnotatedUserMessage: React.FC<AnnotatedUserMessageProps> = ({ text, feedback = [] }) => {
  if (!feedback || feedback.length === 0) {
    return <span>{text}</span>;
  }

  // Find all matches for each feedback item
  const intervals: Array<{ start: number; end: number; feedback: CorrectionFeedback }> = [];

  for (const fb of feedback) {
    if (!fb.original_text) continue;

    // Use saved positions if valid, otherwise find in text
    let start = typeof fb.start_position === 'number' && fb.start_position >= 0 ? fb.start_position : -1;
    let end = typeof fb.end_position === 'number' && fb.end_position > start ? fb.end_position : -1;

    if (start === -1 || end === -1 || text.slice(start, end).toLowerCase() !== fb.original_text.toLowerCase()) {
      const idx = text.toLowerCase().indexOf(fb.original_text.toLowerCase());
      if (idx !== -1) {
        start = idx;
        end = idx + fb.original_text.length;
      }
    }

    if (start !== -1 && end > start) {
      intervals.push({ start, end, feedback: fb });
    }
  }

  // Sort by start position
  intervals.sort((a, b) => a.start - b.start);

  // Build non-overlapping spans
  const spans: TextSpan[] = [];
  let currentIndex = 0;

  for (const interval of intervals) {
    if (interval.start > currentIndex) {
      spans.push({ text: text.slice(currentIndex, interval.start) });
    }
    if (interval.start >= currentIndex) {
      spans.push({
        text: text.slice(interval.start, interval.end),
        feedback: interval.feedback,
      });
      currentIndex = interval.end;
    }
  }

  if (currentIndex < text.length) {
    spans.push({ text: text.slice(currentIndex) });
  }

  return (
    <span className="leading-relaxed">
      {spans.map((span, idx) => {
        if (span.feedback) {
          return <FeedbackTooltip key={idx} text={span.text} feedback={span.feedback} />;
        }
        return <span key={idx}>{span.text}</span>;
      })}
    </span>
  );
};
