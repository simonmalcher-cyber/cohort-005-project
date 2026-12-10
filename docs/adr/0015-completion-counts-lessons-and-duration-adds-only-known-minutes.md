# Completion counts lessons, and a course's duration adds up only known minutes

A course's Completion is the share of its lessons the Student has completed, rounded half up to a whole percent. A course's duration is the sum of the lesson durations that are known; the number of lessons without a duration is reported next to it. A missing duration is never replaced by a stand-in value, in either figure. A duration of 0 is known, not missing.

Completion is 100 only when every lesson is completed and 0 only when none is. Rounding alone never produces either: a course with lessons left shows at most 99, and a course with a lesson completed shows at least 1. 100 and 0 say "finished" and "not started", and rounding must not claim either.

The rule lives in `app/modules/course-progress`. The person who raised ticket #21 chose it, because a figure computed two ways on one page cannot be trusted and a figure must not contain made-up data.

## Considered Options

- **Weight Completion by minutes, a missing duration counting as 0**: needs a fallback when no lesson has a duration, and makes lessons without one worthless to complete.
- **One stand-in duration (1 or 10 minutes) in both figures**: puts minutes on screen that nobody recorded.
- **Make the duration required**: a one-way schema change with a migration and a backfill.
