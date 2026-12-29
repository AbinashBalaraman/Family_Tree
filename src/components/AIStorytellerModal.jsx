import React, { useState } from 'react';
import { useFamily } from '../context/FamilyContext';
import { X, Sparkles, Wand2, Compass, CheckCircle2 } from 'lucide-react';
import { summarizeMember } from '../utils/atlasNarrative';

export default function AIStorytellerModal() {
  const { activeModal, setActiveModal, selectedMember, relationships } = useFamily();
  if (activeModal !== 'ai' || !selectedMember) return null;
  return <Biography key={selectedMember.id} member={selectedMember} relationships={relationships} close={() => setActiveModal(null)} />;
}

function Biography({member: selectedMember, relationships, close}) {
  const [generated, setGenerated] = useState(false);
  const story = generated ? summarizeMember(selectedMember, relationships) : null;

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header ai-header">
          <div className="modal-title-wrapper">
            <div className="ai-title-badge">
              <Sparkles size={16} /> Atlas Storyteller
            </div>
            <h2>Record biography</h2>
          </div>
          <button className="modal-close-btn" onClick={close}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body ai-body">
          <div className="ai-focus-card">
            <img src={selectedMember.avatar} alt={selectedMember.firstName} className="ai-focus-img" />
            <div className="ai-focus-details">
              <h4>{selectedMember.firstName} {selectedMember.lastName}</h4>
              <p>Generation {selectedMember.generation ?? 'not recorded'}</p>
            </div>
            <button 
              className="btn btn-primary glow-btn"
              onClick={() => setGenerated(true)}
            >
              <Wand2 size={16} />
              Generate Biography
            </button>
          </div>

          {story ? (
            <div className="ai-story-output">
              <div className="story-output-title">{story.title}</div>
              <p className="story-output-text">{story.narrative}</p>

              <div className="story-insights-box">
                <h5>Recorded evidence</h5>
                <p>{story.directLinks} direct relationship {story.directLinks === 1 ? 'record' : 'records'} · {story.milestones.length} recorded {story.milestones.length === 1 ? 'milestone' : 'milestones'}</p>
                {story.milestones.map((event, i) => (
                  <div key={i} className="insight-row">
                    <CheckCircle2 size={15} className="insight-icon" />
                    <span>{[event.year, event.title, event.description].filter(Boolean).join(' · ') || 'Undated event'}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="ai-placeholder-box">
              <Compass size={32} className="ai-placeholder-icon" />
              <p>Click "Generate Biography" to assemble a local summary of this person’s recorded facts. No data is sent to an AI service.</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={close}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
