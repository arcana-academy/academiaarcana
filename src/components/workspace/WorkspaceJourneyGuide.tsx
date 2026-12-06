import type { WorkspaceState } from "@/domains/learning";

type WorkspaceJourneyGuideProps = {
  state: WorkspaceState;
  /**
   * False when the learner has no grimório yet. The empty Workspace card below
   * already carries the call to create one, so the guide stays quiet instead of
   * repeating it.
   */
  hasGrimoires?: boolean;
};

const JOURNEY_STEPS = ["Grimório", "Caderno", "Capítulo", "Página"] as const;

const JOURNEY_INSTRUCTIONS = [
  "Selecione um grimório da biblioteca ou crie um novo.",
  "Crie um caderno dentro do grimório selecionado ou escolha um existente.",
  "Crie um capítulo dentro do caderno ou abra um capítulo existente.",
  "Crie ou selecione uma página. Depois, escreva, salve e avance para a Prática.",
] as const;

/** Status text after a step's name: already chosen, current, or still ahead. */
function stepSuffix(index: number, selectedStep: number): string {
  if (index < selectedStep) return " · escolhido";
  return index === selectedStep ? " · etapa atual" : "";
}

/**
 * Instruction for the current step. With an empty library the Workspace empty
 * card already asks for the first grimório, so the guide stays quiet.
 */
function journeyInstruction(selectedStep: number, hasGrimoires: boolean): string | null {
  if (selectedStep === 0 && !hasGrimoires) return null;
  return JOURNEY_INSTRUCTIONS[selectedStep];
}

/** Index of the first hierarchy level not chosen yet (grimório, caderno, capítulo, página). */
function currentJourneyStep(state: WorkspaceState): number {
  const chosen = [state.grimoireId, state.notebookId, state.chapterId];
  const firstMissing = chosen.findIndex((id) => !id);
  return firstMissing === -1 ? chosen.length : firstMissing;
}

/**
 * Explain the next editable level of the existing persisted Workspace hierarchy.
 * This guide never performs a write or assumes that creating a page completes a mission.
 */
export function WorkspaceJourneyGuide({ state, hasGrimoires = true }: WorkspaceJourneyGuideProps) {
  const selectedStep = currentJourneyStep(state);

  return (
    <section
      className="aa-surface academy-path-group"
      aria-labelledby="workspace-journey-heading"
      data-journey-step={JOURNEY_STEPS[selectedStep]}
    >
      <div className="academy-path-group-header">
        <p className="aa-eyebrow">Jornada de aprendizagem</p>
        <h3 id="workspace-journey-heading">Construa seu caminho de estudo</h3>
        <p>
          Cada etapa usa o conteúdo que você criou. As missões e o progresso são
          registrados por ações reais, sem recompensas inventadas.
        </p>
      </div>
      <ol className="aa-list" aria-label="Etapas da criação do conteúdo">
        {JOURNEY_STEPS.map((step, index) => (
          <li
            className="aa-list-item"
            key={step}
            aria-current={index === selectedStep ? "step" : undefined}
          >
            <span>
              {index + 1}. {step}
              {stepSuffix(index, selectedStep)}
            </span>
          </li>
        ))}
      </ol>
      <p role="status" aria-live="polite">
        {journeyInstruction(selectedStep, hasGrimoires)}
      </p>
      {state.pageId ? (
        <p className="aa-state-copy">
          Página selecionada: edite, salve e use as ações de Prática e
          Cronograma disponíveis no editor. Concluir uma tarefa de estudo
          pode gerar uma recompensa registrada; abrir esta página não gera XP.
        </p>
      ) : null}
    </section>
  );
}
