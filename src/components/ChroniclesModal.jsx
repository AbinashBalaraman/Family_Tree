import React from 'react';
import { groupGenerations } from '../utils/atlasNarrative';
import { useFamily } from '../context/FamilyContext';
import { X, BookOpen } from 'lucide-react';

export default function ChroniclesModal() {
  const { activeModal, setActiveModal, members } = useFamily();

  if (activeModal !== 'chronicles') return null;

  const generations = groupGenerations(members);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-card wide-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrapper">
            <h2>📖 Family Atlas Chronicles</h2>
            <span className="modal-subtitle">Comprehensive Generational Dynasty History ({members.length} Documented Members)</span>
          </div>
          <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body chronicles-body">
          <div className="chronicles-intro-banner">
            <BookOpen size={24} className="banner-icon" />
            <div>
              <h3>Your family chronicles</h3>
              <p>Members are grouped by the generation recorded in this tree. Missing generations are listed separately.</p>
            </div>
          </div>

          <div className="generational-chronicle-list">
            {generations.map(([generation, genMembers]) => {
              return (
                <div key={generation ?? 'unknown'} className="dynasty-generation-block">
                  <div className="dynasty-gen-header">
                    <h4>{generation == null ? 'Generation not recorded' : `Generation ${generation}`}</h4>
                    <span className="gen-pill-tag">{genMembers.length} {genMembers.length === 1 ? 'member' : 'members'}</span>
                  </div>
                  <div className="dynasty-members-grid">
                    {genMembers.map(m => (
                      <div key={m.id} className="dynasty-member-tile">
                        <img src={m.avatar} alt={m.firstName} className="dynasty-thumb" />
                        <div className="dynasty-info">
                          <div className="dynasty-name">{m.firstName} {m.lastName}</div>
                          <div className="dynasty-dates">{m.birthYear}–{m.deathYear || ''}</div>
                          <div className="dynasty-occ">{m.occupation || 'Lineage Member'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setActiveModal(null)}>
            Close Chronicles
          </button>
        </div>
      </div>
    </div>
  );
}
