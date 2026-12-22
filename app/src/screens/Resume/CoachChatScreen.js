// app/src/screens/Resume/CoachChatScreen.js — feat/coach-agent: which coach the "build it by chatting" screen shows.
// coachAgent on (admins now, students later): the AI agent (AgentChat). Off, or the student tapped "use the guided
// coach" after the agent failed twice: the current coach (ResumeCoachChat), exactly as before.
import React from "react";
import useFlag from "../../hooks/useFlag";
import { AGENT_FLAG } from "../../resume/agent";

export default function CoachChatScreen(props) {
  const agentOn = useFlag(AGENT_FLAG) === true && !(props.route && props.route.params && props.route.params.guided);
  // loaded only when shown, so the other coach's code isn't pulled in
  const Chat = agentOn ? require("./AgentChat").default : require("./ResumeCoachChat").default;
  return <Chat {...props} />;
}
