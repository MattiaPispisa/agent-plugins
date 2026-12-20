# When a doubt needs a conversation: the flow

Read by blueprint `SKILL.md` on entering *When a doubt needs a conversation*
(Phase 3, and Phase 4 for execution rules); the *Enter* criteria stay there.

- **During**, stay on that doubt. Don't ask other questions from the list:
  they may depend on how this one closes, and would start from a premise about
  to change. Use normal messages, not `AskUserQuestion`: open questions, facts
  found in the code or context, a reformulation if the doubt was badly posed.
- **Close** when the discussion seems to have reached a conclusion: write it
  in 1–2 lines and ask for confirmation with `AskUserQuestion` (e.g.
  "Confirm" / "Keep discussing", in the user's language); without the tool,
  ask the same in a normal message. If the user wants to continue, continue.
- **After confirmation**, record the decision for **Decisions**. If the doubt
  was reformulated, record the new question, not the original. Then rebuild
  the list of doubts: drop those superseded, rewrite those whose premise
  changed, add new ones, reorder by impact. Then resume one question at a
  time.
