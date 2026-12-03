# PathCraft - your career saarthi

AI career guide for Class 10 students in India. Take a short assessment, compare routes worth exploring, follow a dated roadmap and get a weekly plan that adapts to your progress.

> A starting point, not a decision. Students can explore any path.

## Live app
https://PASTE-YOUR-LIVE-LINK-HERE

## The problem
After Class 10, students choose a stream with little guidance. Eight questions can't decide anyone's future, so PathCraft offers routes to explore and compare, not a verdict.

## Features
- **Discover:** an 8-question assessment that finds the top 3 stream matches, with fit scores and career options
- **Compare routes:** put streams side by side before choosing
- **Roadmap:** exams, degrees, skills and milestones at Now, 1 Year, 3 Years and 5 Years, with a "Day in the life" view
- **AI Career Agent:** a weekly action plan with Accept/Skip, streak and progress tracking, and a mentor chat for follow-up questions
- **Tracking that connects:** ticked milestones shape the next weekly plan

## How it works
1. The student answers the assessment.
2. Gemini returns structured JSON with the top 3 matches.
3. The student compares routes and picks one.
4. The app builds a roadmap, and the AI Career Agent turns it into weekly tasks.

## Built with
- Google AI Studio and the Gemini API
- React, TypeScript, Vite

## Run locally
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and add your own Gemini API key (never commit it)
3. Start the app: `npm run dev`

## Testing
Tests use Vitest and mock the Gemini API, so no API key is needed.

`npm test`

They cover input validation, JSON parsing (including code-fenced replies), safe defaults, the weekly plan adapting to ticked milestones, the compare feature, error handling for every API route and the quiz screen (welcome, questions, loading, error and results states).

## Note
PathCraft is guidance to explore options. Students should verify exams, dates and eligibility on official websites.

