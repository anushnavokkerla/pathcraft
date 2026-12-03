import { useState } from 'react';
import { AgentStep } from './components/AgentStep.tsx';
import { ConfettiBurst } from './components/ConfettiBurst.tsx';
import { DiscoverStep } from './components/DiscoverStep.tsx';
import { RoadmapStep } from './components/RoadmapStep.tsx';
import { TopStepper } from './components/TopStepper.tsx';
import type {
  AppStep,
  CareerRoadmap,
  ChatMessage,
  QuizAnswer,
  StreamComparison,
  StreamComparisonSide,
  StreamRecommendation,
  TaskStatus,
  WeeklyTask,
} from './types/pathpilot.ts';

const REQUEST_TIMEOUT_MS = 30000;

async function postJson<T>(url: string, body: unknown, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
    if (!response.ok) {
      throw new Error(payload.error || `Request failed with status ${response.status}`);
    }
    return payload;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The request timed out after 30 seconds. Please tap Retry.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export default function App() {
  const [currentStep, setCurrentStep] = useState<AppStep>(1);
  const [studentName, setStudentName] = useState<string>('');
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswer[]>([]);
  const [recommendations, setRecommendations] = useState<StreamRecommendation[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState<boolean>(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const [selectedStream, setSelectedStream] = useState<StreamRecommendation | null>(null);
  const [roadmap, setRoadmap] = useState<CareerRoadmap | null>(null);
  const [roadmapLoading, setRoadmapLoading] = useState<boolean>(false);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);
  const [completedMilestoneIds, setCompletedMilestoneIds] = useState<string[]>([]);

  const [weeklyTasks, setWeeklyTasks] = useState<WeeklyTask[]>([]);
  const [planLoading, setPlanLoading] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [comparison, setComparison] = useState<StreamComparison | null>(null);
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const [burstKey, setBurstKey] = useState<number>(0);

  const triggerConfetti = () => {
    setBurstKey((prev) => prev + 1);
  };

  const maxUnlockedStep: AppStep = roadmap ? 3 : selectedStream ? 2 : 1;

  const handleSubmitQuiz = async (name: string, finalAnswers: QuizAnswer[]) => {
    setDiscoverLoading(true);
    setDiscoverError(null);
    setRecommendations([]);
    setSelectedStream(null);
    setRoadmap(null);
    setCompletedMilestoneIds([]);
    setWeeklyTasks([]);
    setChatMessages([]);
    setComparison(null);
    setCompareError(null);

    try {
      const data = await postJson<{ recommendations?: StreamRecommendation[] }>('/api/discover', {
        studentName: name,
        answers: finalAnswers,
      });
      if (!Array.isArray(data.recommendations) || data.recommendations.length === 0) {
        throw new Error('No stream recommendations were returned. Please tap Retry.');
      }
      setRecommendations(data.recommendations);
    } catch (err) {
      setDiscoverError(
        err instanceof Error ? err.message : 'Something went wrong while analyzing your quiz.'
      );
    } finally {
      setDiscoverLoading(false);
    }
  };

  const fetchRoadmapForStream = async (stream: StreamRecommendation, nameOverride?: string) => {
    setRoadmapLoading(true);
    setRoadmapError(null);
    try {
      const effectiveName = (nameOverride ?? studentName).trim() || 'Student';
      const data = await postJson<{ roadmap?: CareerRoadmap }>('/api/roadmap', {
        studentName: effectiveName,
        answers: quizAnswers,
        chosenStream: stream,
      });
      if (!data.roadmap || !Array.isArray(data.roadmap.milestones)) {
        throw new Error('Roadmap data was incomplete. Please tap Retry.');
      }
      setRoadmap(data.roadmap);
    } catch (err) {
      setRoadmapError(
        err instanceof Error ? err.message : 'Something went wrong while generating your roadmap.'
      );
    } finally {
      setRoadmapLoading(false);
    }
  };

  const handleSelectStream = async (stream: StreamRecommendation, nameOverride?: string) => {
    const isSameStream = selectedStream?.id === stream.id && roadmap !== null;
    setCurrentStep(2);

    if (isSameStream) {
      return;
    }

    setSelectedStream(stream);
    setRoadmap(null);
    setCompletedMilestoneIds([]);
    setWeeklyTasks([]);
    setPlanError(null);
    setChatMessages([]);
    setChatError(null);

    await fetchRoadmapForStream(stream, nameOverride);
  };

  const handleCompareStreams = async (streamA: string, streamB: string) => {
    setCompareLoading(true);
    setCompareError(null);

    try {
      const data = await postJson<{ comparison?: StreamComparison }>('/api/compare', {
        studentName: studentName.trim(),
        answers: quizAnswers,
        streamA,
        streamB,
      });
      if (!data.comparison?.streamA || !data.comparison?.streamB) {
        throw new Error('Comparison response was incomplete. Please tap Retry.');
      }
      setComparison(data.comparison);
    } catch (err) {
      setCompareError(
        err instanceof Error ? err.message : 'Unable to compare streams right now.'
      );
    } finally {
      setCompareLoading(false);
    }
  };

  const handlePickComparedStream = async (side: StreamComparisonSide) => {
    const existing = recommendations.find(
      (r) => r.shortCode.toLowerCase() === side.shortCode.toLowerCase()
    );
    const chosen: StreamRecommendation = existing ?? {
      id: `compare-${side.shortCode.toLowerCase()}`,
      emoji: side.emoji || '🧭',
      shortCode: side.shortCode,
      streamName: side.name,
      tagline: side.bestFor,
      fitScore: 90,
      whyItFits: side.bestFor,
      emergingCareer: {
        emoji: side.emoji || '🚀',
        title: side.topCareers[0] ?? side.name,
        summary: side.difficultyNote,
      },
      keySubjects: side.coreSubjects,
    };

    const effectiveName = studentName.trim() || 'Student';
    if (!studentName.trim()) {
      setStudentName(effectiveName);
    }
    await handleSelectStream(chosen, effectiveName);
  };

  const handleToggleMilestone = (id: string) => {
    setCompletedMilestoneIds((prev) => {
      const isCurrentlyChecked = prev.includes(id);
      if (!isCurrentlyChecked) {
        triggerConfetti();
        return [...prev, id];
      }
      return prev.filter((item) => item !== id);
    });
  };

  const handleCompleteAndAdvance = (id: string) => {
    setCompletedMilestoneIds((prev) => {
      if (!prev.includes(id)) {
        triggerConfetti();
        return [...prev, id];
      }
      return prev;
    });
  };

  const handleGenerateWeeklyPlan = async () => {
    if (!selectedStream || !roadmap) return;
    setPlanLoading(true);
    setPlanError(null);

    try {
      const data = await postJson<{
        tasks?: Omit<WeeklyTask, 'status' | 'completed'>[];
      }>('/api/weekly-plan', {
        studentName: studentName.trim(),
        answers: quizAnswers,
        chosenStream: selectedStream,
        roadmap,
        completedMilestoneIds,
      });

      if (!Array.isArray(data.tasks) || data.tasks.length === 0) {
        throw new Error('No weekly tasks were returned. Please tap Retry.');
      }

      const hydrated: WeeklyTask[] = data.tasks.map((task, idx) => ({
        ...task,
        id: task.id || `task-${idx + 1}`,
        emoji: task.emoji || '✨',
        minutesChip: task.minutesChip || '45 mins',
        status: 'pending',
        completed: false,
      }));
      setWeeklyTasks(hydrated);
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : 'Could not create your weekly action plan.'
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const handleUpdateTaskStatus = (taskId: string, status: TaskStatus) => {
    setWeeklyTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, status } : task))
    );
  };

  const handleToggleTaskCompleted = (taskId: string) => {
    setWeeklyTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextCompleted = !task.completed;
        if (nextCompleted) {
          triggerConfetti();
        }
        return {
          ...task,
          completed: nextCompleted,
          status: nextCompleted ? 'accepted' : task.status,
        };
      })
    );
  };

  const handleSendChat = async (question: string) => {
    if (!selectedStream || !roadmap) return;
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...chatMessages, userMessage];
    setChatMessages(nextMessages);
    setChatLoading(true);
    setChatError(null);

    try {
      const data = await postJson<{ reply?: string }>('/api/chat', {
        studentName: studentName.trim(),
        answers: quizAnswers,
        chosenStream: selectedStream,
        roadmap,
        completedMilestoneIds,
        weeklyTasks,
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        question,
      });

      if (!data.reply) {
        throw new Error('No reply received. Please try again.');
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Unable to send your question right now.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleRetakeQuiz = () => {
    setRecommendations([]);
    setDiscoverError(null);
    setQuizAnswers([]);
  };

  const handleResetAll = () => {
    setCurrentStep(1);
    setStudentName('');
    setQuizAnswers([]);
    setRecommendations([]);
    setDiscoverError(null);
    setSelectedStream(null);
    setRoadmap(null);
    setRoadmapError(null);
    setCompletedMilestoneIds([]);
    setWeeklyTasks([]);
    setPlanError(null);
    setChatMessages([]);
    setChatError(null);
    setComparison(null);
    setCompareError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#132A28]">
      <ConfettiBurst burstKey={burstKey} />

      <TopStepper
        currentStep={currentStep}
        maxUnlockedStep={maxUnlockedStep}
        studentName={studentName}
        chosenStreamCode={selectedStream?.shortCode}
        onSelectStep={setCurrentStep}
        onReset={handleResetAll}
      />

      <main className="flex-1">
        {currentStep === 1 && (
          <DiscoverStep
            studentName={studentName}
            onNameChange={setStudentName}
            answers={quizAnswers}
            onAnswersChange={setQuizAnswers}
            recommendations={recommendations}
            selectedStream={selectedStream}
            isLoading={discoverLoading}
            error={discoverError}
            comparison={comparison}
            isComparing={compareLoading}
            compareError={compareError}
            onSubmitQuiz={handleSubmitQuiz}
            onSelectStream={handleSelectStream}
            onRetakeQuiz={handleRetakeQuiz}
            onCompareStreams={handleCompareStreams}
            onPickComparedStream={handlePickComparedStream}
          />
        )}

        {currentStep === 2 && selectedStream && (
          <RoadmapStep
            studentName={studentName}
            selectedStream={selectedStream}
            roadmap={roadmap}
            completedMilestoneIds={completedMilestoneIds}
            isLoading={roadmapLoading}
            error={roadmapError}
            onToggleMilestone={handleToggleMilestone}
            onCompleteAndAdvance={handleCompleteAndAdvance}
            onRetryRoadmap={() => fetchRoadmapForStream(selectedStream)}
            onBackToDiscover={() => setCurrentStep(1)}
            onProceedToAgent={() => setCurrentStep(3)}
          />
        )}

        {currentStep === 3 && selectedStream && roadmap && (
          <AgentStep
            studentName={studentName}
            selectedStream={selectedStream}
            roadmap={roadmap}
            completedMilestoneIds={completedMilestoneIds}
            weeklyTasks={weeklyTasks}
            isGeneratingPlan={planLoading}
            planError={planError}
            chatMessages={chatMessages}
            isSendingChat={chatLoading}
            chatError={chatError}
            onGenerateWeeklyPlan={handleGenerateWeeklyPlan}
            onUpdateTaskStatus={handleUpdateTaskStatus}
            onToggleTaskCompleted={handleToggleTaskCompleted}
            onSendChat={handleSendChat}
            onBackToRoadmap={() => setCurrentStep(2)}
          />
        )}
      </main>
    </div>
  );
}
