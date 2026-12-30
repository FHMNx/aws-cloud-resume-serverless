import { useEffect, useRef, useState, type FormEvent } from 'react';

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');

interface ContactFormState {
  name: string;
  email: string;
  message: string;
}

const SKILLS = [
  'AWS Lambda',
  'Amazon DynamoDB',
  'AWS Amplify',
  'IAM & Budgets',
  'TypeScript',
  'React / Next.js',
  'Node.js / Express',
  'Spring Boot',
  'PostgreSQL & Redis',
  'Docker & Linux VPS',
];

const PROJECTS = [
  {
    name: 'AWS Serverless Cloud Resume',
    stack: 'AWS Lambda · DynamoDB · Amplify · TypeScript',
    summary:
      'Serverless portfolio with single-table DynamoDB storage, atomic visitor counter, and contact API running at $0 idle cost.',
  },
  {
    name: 'MoonFleet & MoonTrack GPS Platform',
    stack: 'Next.js · TypeScript · Drizzle ORM · PostgreSQL · Redis · Flutter',
    summary:
      'Production GPS fleet tracking and telematics platform with real-time device ingestion and OSRM road-snapping.',
  },
  {
    name: 'DreamX-Holdings & Splendid',
    stack: 'Spring Boot · Docker · Full-Stack Web',
    summary:
      'Custom e-commerce, distribution, and containerized backend services deployed for production workloads.',
  },
];

export default function App() {
  const [visitors, setVisitors] = useState<number | null>(null);
  const [visitorError, setVisitorError] = useState<string | null>(null);

  const [form, setForm] = useState<ContactFormState>({
    name: '',
    email: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Prevents double-incrementing in React StrictMode during local dev
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    if (!API_URL) {
      setVisitorError('API URL not configured');
      return;
    }

    const syncVisitorCount = async () => {
      try {
        const alreadyCounted = sessionStorage.getItem('resume_visited') === 'true';
        const response = await fetch(`${API_URL}/visitors`, {
          method: alreadyCounted ? 'GET' : 'POST',
        });

        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`);
        }

        const data: { count: number } = await response.json();
        setVisitors(data.count);
        sessionStorage.setItem('resume_visited', 'true');
      } catch (err) {
        setVisitorError(err instanceof Error ? err.message : 'Unable to load views');
      }
    };

    void syncVisitorCount();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!API_URL) return;

    setSubmitting(true);
    setSubmitStatus(null);

    try {
      const response = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data: { message?: string; error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      setSubmitStatus({
        type: 'success',
        text: 'Message received and saved to Amazon DynamoDB!',
      });
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setSubmitStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Something went wrong',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <header className="hero">
        <div className="badge">
          <span className="dot" />
          Live Serverless Views:{' '}
          <strong>
            {visitorError ? visitorError : visitors === null ? 'Loading...' : visitors}
          </strong>
        </div>

        <h1>Abdullah Fahman</h1>
        <p className="subtitle">
          Software Engineering Undergraduate · Full-Stack &amp; AWS Cloud Developer
        </p>

        <div className="links">
          <a href="https://github.com/FHMNx" target="_blank" rel="noreferrer">
            GitHub (@FHMNx)
          </a>
          <a
            href="https://github.com/FHMNx/aws-cloud-resume-serverless"
            target="_blank"
            rel="noreferrer"
          >
            Architecture Repo
          </a>
          <a href="#contact">Contact Me</a>
        </div>
      </header>

      <main className="content">
        <section className="card">
          <h2>Cloud Architecture</h2>
          <p className="muted">
            This resume runs on a 100% serverless AWS stack: React + TypeScript hosted on{' '}
            <strong>AWS Amplify</strong>, calling an <strong>AWS Lambda</strong> (Node.js 22)
            Function URL backed by a single-table <strong>Amazon DynamoDB</strong> database
            in <code>ap-south-1</code>.
          </p>
        </section>

        <section className="card">
          <h2>Technical Skills</h2>
          <div className="tags">
            {SKILLS.map((skill) => (
              <span key={skill} className="tag">
                {skill}
              </span>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Experience &amp; Education</h2>
          <div className="timeline-item">
            <h3>Lead Developer — MoonForge Software Solutions</h3>
            <p className="muted">
              Leading backend, database, and server infrastructure for web, mobile, and GPS
              telematics platforms.
            </p>
          </div>
          <div className="timeline-item">
            <h3>BSc (Hons) in Software Engineering (3rd Year)</h3>
            <p className="muted">
              Java Institute for Advanced Technology (Birmingham City University curriculum).
            </p>
          </div>
        </section>

        <section className="card">
          <h2>Featured Projects</h2>
          <div className="projects">
            {PROJECTS.map((project) => (
              <article key={project.name} className="project">
                <h3>{project.name}</h3>
                <p className="stack">{project.stack}</p>
                <p className="muted">{project.summary}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="card">
          <h2>Get in Touch</h2>
          <p className="muted">
            Messages submitted here are validated by AWS Lambda and persisted directly to
            DynamoDB.
          </p>

          <form onSubmit={handleSubmit} className="form">
            <label>
              Name
              <input
                type="text"
                required
                placeholder="Your name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label>
              Email
              <input
                type="email"
                required
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>

            <label>
              Message
              <textarea
                rows={4}
                required
                placeholder="Let's connect about cloud, DevOps, or software engineering..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </label>

            <button type="submit" disabled={submitting}>
              {submitting ? 'Sending to AWS...' : 'Send Message'}
            </button>

            {submitStatus && (
              <p className={`status ${submitStatus.type}`}>{submitStatus.text}</p>
            )}
          </form>
        </section>
      </main>

      <footer className="footer">
        Built with AWS Amplify, Lambda &amp; DynamoDB · Zero Idle Cost Serverless Architecture
      </footer>
    </div>
  );
}