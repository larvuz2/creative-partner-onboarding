import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, Sphere } from '@react-three/drei';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronLeft, Gamepad2, Mic2, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { Suspense, useMemo, useReducer, useRef, useState } from 'react';
import * as THREE from 'three';

type Stage = 'arrival' | 'intent' | 'taste' | 'dna' | 'directions' | 'checkpoint' | 'seed' | 'memory' | 'complete';
type Choice = { id: string; label: string; detail: string; tone?: string };
type Decision = { stage: Stage; choice: string };

type State = {
  stage: Stage;
  selectedIntent?: string;
  tasteLikes: string[];
  tasteAvoids: string[];
  direction?: string;
  firstArtifact?: string;
  decisions: Decision[];
};

type Action =
  | { type: 'choose'; choice: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reset' };

const stages: Stage[] = ['arrival', 'intent', 'taste', 'dna', 'directions', 'checkpoint', 'seed', 'memory', 'complete'];

const intentChoices: Choice[] = [
  { id: 'character', label: 'Build a character', detail: 'Fastest emotional hook. Profile into protagonist.' },
  { id: 'world', label: 'Create a world', detail: 'A living universe with rules, places, rivals.' },
  { id: 'game', label: 'Develop a game', detail: 'Turn identity into mechanics and quests.' },
  { id: 'surprise', label: 'Let AI guide me', detail: 'The partner makes the first creative move.' },
];

const tasteChoices: Choice[] = [
  { id: 'mythic', label: 'Mythic + intimate', detail: 'Legendary, but emotionally close.', tone: '+ grounded fantasy' },
  { id: 'weird', label: 'Weird but elegant', detail: 'Strange forms, premium restraint.', tone: '+ beautiful weirdness' },
  { id: 'gamefeel', label: 'Readable game feel', detail: 'Clear silhouette, objective, reward loop.', tone: '+ playable clarity' },
  { id: 'less-saas', label: 'Less SaaS, more cinema', detail: 'No dashboard energy. More world presence.', tone: '- generic SaaS' },
];

const directionChoices: Choice[] = [
  { id: 'neon-myth', label: 'The Neon Myth', detail: 'A quiet protagonist in a luminous broken archive.' },
  { id: 'soft-apocalypse', label: 'Soft Apocalypse Studio', detail: 'Beautiful ruins, gentle danger, cinematic silence.' },
  { id: 'elegant-monster', label: 'The Elegant Monster', detail: 'Creature identity, refined horror, playable transformation.' },
];

const artifactChoices: Choice[] = [
  { id: 'character-profile', label: 'Character profile', detail: 'Name, power, weakness, visual rules.' },
  { id: 'world-bible', label: 'World bible', detail: 'Locations, rival, tone, story gravity.' },
  { id: 'game-loop', label: 'Game concept', detail: 'Mechanic, quest, enemies, reward loop.' },
  { id: 'trailer', label: '30-sec trailer', detail: 'Cinematic beats for first reveal.' },
];

function reducer(state: State, action: Action): State {
  if (action.type === 'reset') return initialState;
  const index = stages.indexOf(state.stage);
  if (action.type === 'back') return { ...state, stage: stages[Math.max(0, index - 1)] };
  if (action.type === 'next') return { ...state, stage: stages[Math.min(stages.length - 1, index + 1)] };

  const nextStage = stages[Math.min(stages.length - 1, index + 1)];
  const decisions = [...state.decisions, { stage: state.stage, choice: action.choice }];

  if (state.stage === 'intent') {
    return { ...state, selectedIntent: action.choice, decisions, stage: nextStage };
  }
  if (state.stage === 'taste') {
    const selected = tasteChoices.find((item) => item.id === action.choice);
    const tone = selected?.tone || '';
    const isAvoid = tone.startsWith('-');
    return {
      ...state,
      tasteLikes: isAvoid ? state.tasteLikes : [...new Set([...state.tasteLikes, tone.replace('+ ', '')])],
      tasteAvoids: isAvoid ? [...new Set([...state.tasteAvoids, tone.replace('- ', '')])] : state.tasteAvoids,
      decisions,
      stage: nextStage,
    };
  }
  if (state.stage === 'directions' || state.stage === 'checkpoint') {
    return { ...state, direction: action.choice, decisions, stage: nextStage };
  }
  if (state.stage === 'seed') {
    return { ...state, firstArtifact: action.choice, decisions, stage: nextStage };
  }
  return { ...state, decisions, stage: nextStage };
}

const initialState: State = {
  stage: 'arrival',
  tasteLikes: ['cinematic tension', 'taste gates'],
  tasteAvoids: ['generic dashboards'],
  decisions: [],
};

function useReducedMotion() {
  const [reduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  return reduced;
}

function StarField({ activeStage }: { activeStage: Stage }) {
  const reduced = useReducedMotion();
  const count = reduced ? 250 : window.innerWidth < 700 ? 520 : 1300;
  const ref = useMemo(() => new THREE.BufferGeometry(), []);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 3 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.55;
      arr[i * 3 + 2] = radius * Math.cos(phi);
    }
    return arr;
  }, [count]);

  const pointsRef = useRef<THREE.Points>(null);
  ref.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  useFrame(({ clock }) => {
    if (reduced || !pointsRef.current) return;
    pointsRef.current.rotation.y = clock.elapsedTime * 0.018;
    pointsRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.16) * 0.035;
  });

  const color = activeStage === 'complete' ? '#f8d7ff' : activeStage === 'taste' ? '#c4b5fd' : '#fff7ed';

  return (
    <points ref={pointsRef} geometry={ref}>
      <pointsMaterial size={0.024} color={color} transparent opacity={0.74} depthWrite={false} />
    </points>
  );
}

function CreativeCore({ stage }: { stage: Stage }) {
  const coreRef = useRef<THREE.Group>(null);
  const intensity = stages.indexOf(stage) / (stages.length - 1);
  useFrame(({ clock }) => {
    if (!coreRef.current) return;
    coreRef.current.rotation.y = clock.elapsedTime * 0.24;
    coreRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.5) * 0.1;
    const scale = 1 + Math.sin(clock.elapsedTime * 1.2) * 0.035 + intensity * 0.14;
    coreRef.current.scale.setScalar(scale);
  });

  const orbit = useMemo(() => {
    const points: [number, number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2;
      points.push([Math.cos(a) * 1.8, Math.sin(a) * 0.42, Math.sin(a) * 0.8]);
    }
    return points;
  }, []);

  return (
    <group ref={coreRef}>
      <Sphere args={[0.52, 48, 48]}>
        <meshStandardMaterial color="#eee7ff" emissive="#7c3aed" emissiveIntensity={0.75 + intensity} roughness={0.28} metalness={0.1} />
      </Sphere>
      <Line points={orbit} color="#a78bfa" transparent opacity={0.42} lineWidth={1.2} />
      <Line points={orbit.map(([x, y, z]) => [z, x * 0.5, y] as [number, number, number])} color="#fb7185" transparent opacity={0.28} lineWidth={1} />
    </group>
  );
}

function UniverseCanvas({ stage }: { stage: Stage }) {
  return (
    <div className="universe" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 6.5], fov: 48 }} dpr={[1, 1.45]} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
        <color attach="background" args={['#07070a']} />
        <fog attach="fog" args={['#07070a', 6, 18]} />
        <ambientLight intensity={0.65} />
        <pointLight position={[2, 2, 4]} intensity={16} color="#c4b5fd" />
        <Suspense fallback={null}>
          <StarField activeStage={stage} />
          <Float speed={1.1} rotationIntensity={0.12} floatIntensity={0.26}>
            <CreativeCore stage={stage} />
          </Float>
        </Suspense>
      </Canvas>
      <div className="universe-gradient" />
    </div>
  );
}

function Progress({ stage }: { stage: Stage }) {
  const current = stages.indexOf(stage);
  return (
    <div className="progress-rail" aria-label="Onboarding progress">
      {stages.map((item, index) => (
        <div key={item} className={`progress-dot ${index <= current ? 'active' : ''}`}>
          <span>{item.replace('-', ' ')}</span>
        </div>
      ))}
    </div>
  );
}

function TasteMemory({ state }: { state: State }) {
  return (
    <aside className="taste-panel">
      <p className="eyebrow">Taste Memory</p>
      <h3>Visible, editable, earned.</h3>
      <div className="memory-block">
        <span>Likes</span>
        {[...new Set(state.tasteLikes)].map((item) => <p key={item}>+ {item}</p>)}
      </div>
      <div className="memory-block muted">
        <span>Avoids</span>
        {[...new Set(state.tasteAvoids)].map((item) => <p key={item}>− {item}</p>)}
      </div>
    </aside>
  );
}

function ChoiceButton({ choice, onPick }: { choice: Choice; onPick: (id: string) => void }) {
  return (
    <button className="choice-card" onClick={() => onPick(choice.id)}>
      <span>{choice.label}</span>
      <p>{choice.detail}</p>
      <ArrowRight size={16} />
    </button>
  );
}

function stageContent(state: State) {
  switch (state.stage) {
    case 'arrival':
      return {
        eyebrow: 'Enter the Creative Field',
        title: 'Your Creative Partner makes the first move.',
        body: 'This is not an app setup. It is a first playable conversation: the system proposes, you steer, taste becomes memory, and a world begins to form.',
        choices: [
          { id: 'speak', label: 'Speak', detail: 'Start with voice and steer naturally.' },
          { id: 'type', label: 'Type', detail: 'Use chat commands and corrections.' },
          { id: 'guided', label: 'Let AI guide me', detail: 'The partner opens with a point of view.' },
        ],
      };
    case 'intent':
      return { eyebrow: 'Intent Spark', title: 'What should the universe build toward?', body: 'The partner recommends character + world because it creates the richest foundation. You can override it.', choices: intentChoices };
    case 'taste':
      return { eyebrow: 'Taste Calibration', title: 'Show me what feels like you.', body: 'React quickly. Pick, reject, remix. The system learns from taste decisions, not questionnaires.', choices: tasteChoices };
    case 'dna':
      return { eyebrow: 'Creative DNA', title: 'Your signal is forming.', body: 'Cinematic, mysterious, emotionally grounded, premium, not generic — with room for strange worlds.', choices: [
        { id: 'correct', label: 'That’s right', detail: 'Lock this signal for the first proposal.' },
        { id: 'weirder', label: 'Make it weirder', detail: 'Push away from safe taste.' },
        { id: 'lighter', label: 'Less dark', detail: 'Keep mystery, reduce heaviness.' },
      ] };
    case 'directions':
      return { eyebrow: 'Partner’s Opening Move', title: 'I made you three directions.', body: 'Each one has mood, world logic, risk, and project potential. Choose what feels worth expanding.', choices: directionChoices };
    case 'checkpoint':
      return { eyebrow: 'Creative Director Checkpoint', title: 'Before I build further, choose the direction worth expanding.', body: 'This is the taste gate. The partner can lead, but not silently continue.', choices: [
        { id: state.direction || 'chosen', label: 'Continue selected direction', detail: 'Expand the strongest thread into a world seed.' },
        { id: 'merge', label: 'Merge two directions', detail: 'Let the partner combine the best tension.' },
        { id: 'ai-defend', label: 'Let AI choose + defend it', detail: 'The partner argues for one path, you still approve.' },
      ] };
    case 'seed':
      return { eyebrow: 'World / Project Seed', title: 'The direction becomes a constellation.', body: 'Character, world, story, visual style, game possibility, video possibility, and first artifact.', choices: artifactChoices };
    case 'memory':
      return { eyebrow: 'Memory Contract', title: 'What should I remember?', body: 'Taste memory should be visible and consensual. Approve the signals, edit them, or continue without memory.', choices: [
        { id: 'remember', label: 'Remember all', detail: 'Future ideas start closer to your taste.' },
        { id: 'edit', label: 'Edit memory', detail: 'Review likes, avoids, tone, and decision rules.' },
        { id: 'not-yet', label: 'Do not remember yet', detail: 'Continue with temporary taste only.' },
      ] };
    default:
      return { eyebrow: 'Begin Creative Partner Mode', title: 'Your first mission is ready.', body: 'I recommend creating the first artifact now: a cinematic character/world seed based on your taste profile.', choices: [
        { id: 'start', label: 'Start now', detail: 'Enter the creative system with momentum.' },
        { id: 'more', label: 'Generate more options', detail: 'Ask the partner for alternatives.' },
        { id: 'save', label: 'Save direction', detail: 'Keep this universe seed for later.' },
      ] };
  }
}

function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const content = stageContent(state);
  const progress = Math.round(((stages.indexOf(state.stage) + 1) / stages.length) * 100);

  return (
    <main className="app-shell">
      <UniverseCanvas stage={state.stage} />
      <header className="topbar">
        <div>
          <span className="brand">Creative Partner</span>
          <span className="build-tag">3D onboarding prototype</span>
        </div>
        <button className="ghost" onClick={() => dispatch({ type: 'reset' })}><RotateCcw size={15} />Reset</button>
      </header>

      <Progress stage={state.stage} />

      <section className="stage-layout">
        <TasteMemory state={state} />

        <AnimatePresence mode="wait">
          <motion.div
            key={state.stage}
            className="main-card"
            initial={{ opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.98 }}
            transition={{ duration: 0.38, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="card-topline">
              <span>{content.eyebrow}</span>
              <span>{progress}% formed</span>
            </div>
            <h1>{content.title}</h1>
            <p className="lede">{content.body}</p>

            <div className="choice-grid">
              {content.choices.map((choice) => <ChoiceButton key={choice.id} choice={choice} onPick={(id) => dispatch({ type: state.stage === 'arrival' ? 'next' : 'choose', choice: id })} />)}
            </div>

            <div className="command-bar">
              <button className="back" disabled={state.stage === 'arrival'} onClick={() => dispatch({ type: 'back' })}><ChevronLeft size={16} /> Back</button>
              <div className="voice-pill"><Mic2 size={18} /><span>Say: “Less SaaS, more cinema.”</span></div>
              <button className="next" onClick={() => dispatch({ type: 'next' })}>Skip gate <ArrowRight size={16} /></button>
            </div>
          </motion.div>
        </AnimatePresence>

        <aside className="decision-panel">
          <p className="eyebrow">Partner Lead</p>
          <h3>I’ll propose. You make the taste call.</h3>
          <div className="partner-card">
            <Sparkles size={18} />
            <p>{state.stage === 'directions' ? 'I would avoid generic futuristic branding. These directions have stronger taste.' : 'I am preparing the next move before you ask.'}</p>
          </div>
          <div className="queue-list">
            <div><Check size={14} /> Direction approval</div>
            <div><Wand2 size={14} /> Taste correction</div>
            <div><Gamepad2 size={14} /> First artifact choice</div>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default App;
