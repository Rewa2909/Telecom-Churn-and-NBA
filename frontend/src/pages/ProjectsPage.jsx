import { useEffect, useState } from "react";
import { BarChart3, FilePlus2, FolderKanban, FlaskConical, Trash2 } from "lucide-react";
import { errorMessage, getModelMetrics } from "../api";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../components/PageState";

const STORAGE_KEY = "nexion.analysis-projects.v1";

function readProjects() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  const parsed = JSON.parse(stored);
  if (!Array.isArray(parsed)) throw new Error("Saved analysis projects are not in the expected format.");
  return parsed;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [projectError, setProjectError] = useState("");
  const [apiError, setApiError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    try { setProjects(readProjects()); } catch (error) { setProjectError(error.message); }
    getModelMetrics().then(setMetrics).catch((error) => setApiError(errorMessage(error)));
  }, []);

  function persist(nextProjects) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProjects));
      setProjects(nextProjects);
      setProjectError("");
      return true;
    } catch (error) {
      setProjectError(`Could not save this project in browser storage: ${error.message}`);
      return false;
    }
  }

  function createProject(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const project = { id: crypto.randomUUID(), name: name.trim(), description: description.trim(), createdAt: new Date().toISOString() };
    if (persist([project, ...projects])) { setName(""); setDescription(""); }
  }

  function removeProject(id) {
    persist(projects.filter((project) => project.id !== id));
  }

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Analyst workbench" title="Analysis Projects" description="Organize investigation workstreams and review insights from the current model and customer dataset." />
      {projectError && <ErrorState message={projectError} />}
      <div className="projects-layout">
        <section className="panel project-create">
          <div className="section-heading"><div><span className="eyebrow">Workspace organization</span><h3>Start an analysis project</h3></div><FilePlus2 size={18}/></div>
          <form onSubmit={createProject} className="project-form">
            <label>Project name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Early-tenure retention review" maxLength={100}/></label>
            <label>Objective or notes<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the question or cohort to investigate..." rows={4} maxLength={500}/></label>
            <button type="submit" className="primary-button">Create project</button>
          </form>
          <p className="storage-note">Project organization is stored in this browser; analysis data remains connected to the backend dataset.</p>
        </section>

        <section className="panel project-list-panel">
          <div className="section-heading"><div><span className="eyebrow">Your workspace</span><h3>Analysis projects</h3></div><span className="count-chip">{projects.length} projects</span></div>
          <div className="project-list">
            {projects.length ? projects.map((project) => (
              <article className="project-card" key={project.id}>
                <span className="project-icon"><FolderKanban size={18}/></span>
                <div className="project-copy"><strong>{project.name}</strong><p>{project.description || "No objective or notes added."}</p><small>Created {new Date(project.createdAt).toLocaleDateString()}</small></div>
                <button className="icon-button danger" onClick={() => removeProject(project.id)} aria-label={`Delete ${project.name}`}><Trash2 size={15}/></button>
              </article>
            )) : <EmptyState title="No projects yet" description="Create an analysis project to keep your investigation questions and reports organized." />}
          </div>
        </section>
      </div>

      <section className="panel model-insights">
        <div className="section-heading"><div><span className="eyebrow">Model report</span><h3>Active churn model</h3></div><FlaskConical size={18}/></div>
        {apiError ? <ErrorState message={apiError}/> : !metrics ? <LoadingState label="Loading model report..." /> : (
          <div className="model-metric-row">
            <div><span>Model quality · ROC-AUC</span><strong>{metrics.roc_auc.toFixed(3)}</strong></div>
            <div><span>Average precision</span><strong>{metrics.average_precision.toFixed(3)}</strong></div>
            <div><span>Training samples</span><strong>{metrics.training_samples.toLocaleString()}</strong></div>
            <div><span>Model features</span><strong>{metrics.features.length}</strong></div>
          </div>
        )}
        {metrics && <div className="report-note"><BarChart3 size={15}/>Metrics are read from the model training artifact. This platform does not claim randomized treatment effects; action uplift remains the existing conservative proxy.</div>}
        {metrics && metrics.classification_report?.["1"] && <div className="model-metric-row secondary">
          <div><span>Churn-class precision</span><strong>{(metrics.classification_report["1"].precision * 100).toFixed(1)}%</strong></div>
          <div><span>Churn-class recall</span><strong>{(metrics.classification_report["1"].recall * 100).toFixed(1)}%</strong></div>
          <div><span>Test samples</span><strong>{metrics.testing_samples.toLocaleString()}</strong></div>
          <div><span>Numeric / categorical</span><strong>{metrics.numeric_features.length} / {metrics.categorical_features.length}</strong></div>
        </div>}
      </section>
    </div>
  );
}
