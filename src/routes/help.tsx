import { createFileRoute, Link } from "@tanstack/react-router";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/help")({
  head: () => ({ meta: [
    { title: "Navigation help — RepLog" }, { name: "description", content: "Common questions about plans, training, cardio and statistics in RepLog." },
    { property: "og:title", content: "Navigation help — RepLog" }, { property: "og:description", content: "Find your way around RepLog with common questions and answers." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: HelpPage,
});

const questions = [
  ["How do I create a training plan?", "On the home screen, open Plan training. Enter a name and tap Create. In the plan, choose Add exercises, then a body area, exercise type and muscle group. Set your sets, reps and weight."],
  ["How do I remove an accidentally selected exercise?", "In the exercise selection, tap the orange minus next to the selected exercise. This removes it from the plan, including its plan targets, and dissolves a superset containing it."],
  ["Where do I find training cycles?", "Open Plan training, then Training cycles. Create your cycle and phases there. The app automatically fills in fewer sets and reduced weight in deload weeks."],
  ["How do I plan training days?", "Open the calendar bar on the home screen, select a day and assign a plan. You can change the month and year and repeat the appointment. Each plan has its own color."],
  ["How do I start and log a workout?", "Tap Start training on the home screen. Choose your plan and exercise in the training, then log the completed sets. You can also continue an open training."],
  ["How do I log cardio?", "Select your cardio activity in the training. Start the stopwatch and stop it when finished; the time is entered automatically. Add distance if useful and confirm with Cardio done. Training zone, heart rate and watts are optional; you can also enter the time by hand."],
  ["Where can I see my progress?", "Open Statistics on the home screen. Overall progress combines all exercises per completed training. Exercise progress shows one exercise, and Cardio progress shows the values recorded for a cardio activity."],
  ["How do I customize the home screen?", "Open Menu, then Customize home. Hold a marked tile briefly with your finger, then drag it. Use the size controls or the corner to resize it, and finish editing when you are done."],
  ["How do I change the language and colors?", "Open Menu and tap Language or Appearance. Each section opens separately so you can choose your language or accent color."],
  ["Can I connect Apple Health or a fitness tracker?", "Connect apps currently shows an overview only. No real connection or automatic transfer is available yet; cardio values must be entered manually."],
] as const;

function HelpPage() {
  const { t } = usePreferences();
  return <Screen>
    <AppHeader title={t("Navigation help (FAQ)")} back={{ to: "/home" }} />
    <p className="mb-4 text-sm text-muted-foreground">{t("Tap a question to open the answer.")}</p>
    <Accordion type="multiple" className="mb-5 rounded-3xl bg-card px-5">
      {questions.map(([question, answer], index) => <AccordionItem key={question} value={String(index)}>
        <AccordionTrigger className="min-h-14 text-left text-base font-semibold">{t(question)}</AccordionTrigger>
        <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{t(answer)}</AccordionContent>
      </AccordionItem>)}
    </Accordion>
    <Link to="/contact" className="flex min-h-12 items-center justify-center rounded-2xl bg-secondary px-4 font-semibold">{t("Contact")}</Link>
  </Screen>;
}