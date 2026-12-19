import { view, events } from "@forge/bridge";
import "./style.css";
const status = document.querySelector<HTMLElement>("[role=status]")!;
const useTrigger = async () => {
  try {
    await view.submit({ issueKey: "{{issue.key}}" });
    status.textContent = "Using {{issue.key}}. Select Next to save.";
  } catch {
    status.textContent =
      "Could not submit this configuration. Reopen the action.";
  }
};
document.querySelector("button")!.onclick = useTrigger;
void events.on("AUTOMATION_ACTION_SUBMIT", useTrigger);
