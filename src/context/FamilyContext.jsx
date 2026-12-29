import React, { createContext, useState, useContext, useEffect, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { INITIAL_MEMBERS, INITIAL_RELATIONSHIPS } from '../data/initialFamilyData';
import { TREE_KEY, loadAtlas, readBackup } from '../utils/atlasBackup';
import { calculateRadialLayout } from '../utils/radialLayout';

const FamilyContext = createContext(null);

export const useFamily = () => {
  const context = useContext(FamilyContext);
  if (!context) {
    throw new Error('useFamily must be used within a FamilyProvider');
  }
  return context;
};

export const FamilyProvider = ({ children }) => {
  const [loaded] = useState(() => {
    const defaults = {members: INITIAL_MEMBERS, relationships: INITIAL_RELATIONSHIPS, focusMemberId:'sarah-johnson-1891'};
    // The browser may deny access even to the storage property.
    return loadAtlas({getItem: key => window.localStorage.getItem(key)}, defaults);
  });
  const [members, setMembers] = useState(loaded.tree.members);
  const [relationships, setRelationships] = useState(loaded.tree.relationships);
  const [focusMemberId, setFocusMemberId] = useState(loaded.tree.focusMemberId);
  const [selectedMemberId, setSelectedMemberId] = useState(loaded.tree.focusMemberId);
  const [canSave, setCanSave] = useState(!loaded.problem);
  const [storageMessage, setStorageMessage] = useState(loaded.problem || '');
  const [hoveredMemberId, setHoveredMemberId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBranchFilter, setActiveBranchFilter] = useState('all'); // 'all', 'paternal', 'maternal', 'spouse', 'descendant'
  
  // Canvas Viewport Transform
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 0.92 });

  // Modal State
  const [activeModal, setActiveModal] = useState(null); // 'profile' | 'add' | 'edit' | 'chronicles' | 'ai' | 'export'
  const [modalTargetMemberId, setModalTargetMemberId] = useState(null);

  // A single storage write prevents a new set of members being paired with old edges.
  useEffect(() => {
    if (!canSave) return;
    try {
      localStorage.setItem(TREE_KEY, JSON.stringify({version:'2.0', members, relationships, focusMemberId}));
      setStorageMessage('');
    } catch {
      setStorageMessage('The current tree is in memory only. Export a JSON backup before closing this page.');
    }
  }, [members, relationships, focusMemberId, canSave]);

  // Compute Layout Memoized
  const layout = useMemo(() => {
    return calculateRadialLayout(members, relationships, focusMemberId);
  }, [members, relationships, focusMemberId]);

  // Get Member by ID helper
  const getMember = (id) => members.find(m => m.id === id);

  // Focus & Selection Helpers
  const selectMember = (id) => {
    setSelectedMemberId(id);
  };

  const setFocusPerson = (id) => {
    setFocusMemberId(id);
    setSelectedMemberId(id);
  };

  // CRUD: Add Member
  const addMember = (memberData, relationship = null) => {
    const newId = memberData.id || `member-${uuidv4().slice(0, 8)}`;
    const newMember = {
      id: newId,
      firstName: memberData.firstName || 'NEW',
      lastName: memberData.lastName || 'MEMBER',
      gender: memberData.gender || 'female',
      birthYear: memberData.birthYear || '',
      deathYear: memberData.deathYear || null,
      birthPlace: memberData.birthPlace || '',
      occupation: memberData.occupation || '',
      avatar: memberData.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      bio: memberData.bio || '',
      generation: memberData.generation ?? null,
      branch: memberData.branch || 'descendant',
      vitalStats: memberData.vitalStats || {},
      timeline: memberData.timeline || []
    };

    const updatedMembers = [...members, newMember];
    let updatedRelationships = [...relationships];

    if (relationship && relationship.targetId) {
      updatedRelationships.push({
        id: `rel-${uuidv4().slice(0, 8)}`,
        from: relationship.type === 'child' ? relationship.targetId : newId,
        to: relationship.type === 'child' ? newId : relationship.targetId,
        type: relationship.type === 'spouse' ? 'marriage' : (relationship.type === 'sibling' ? 'sibling' : 'parent-child')
      });
    }

    setMembers(updatedMembers);
    setRelationships(updatedRelationships);
    setSelectedMemberId(newId);
    return newId;
  };

  // CRUD: Update Member
  const updateMember = (id, updatedFields) => {
    setMembers(prev => prev.map(m => m.id === id ? { ...m, ...updatedFields } : m));
  };

  // CRUD: Delete Member
  const deleteMember = (id) => {
    if (members.length <= 1) {
      alert('Cannot delete the last remaining family member.');
      return;
    }
    setMembers(prev => prev.filter(m => m.id !== id));
    setRelationships(prev => prev.filter(r => r.from !== id && r.to !== id));
    if (selectedMemberId === id) {
      const remaining = members.filter(m => m.id !== id);
      setSelectedMemberId(remaining[0]?.id || null);
    }
    if (focusMemberId === id) {
      const remaining = members.filter(m => m.id !== id);
      setFocusMemberId(remaining[0]?.id || null);
    }
  };

  // Add Relationship
  const addRelationship = (from, to, type) => {
    if (relationships.some(r => r.from === from && r.to === to && r.type === type)) return;
    const newRel = {
      id: `rel-${uuidv4().slice(0, 8)}`,
      from,
      to,
      type
    };
    setRelationships(prev => [...prev, newRel]);
  };

  // Reset to Factory Default Data
  const resetToDefaultData = () => {
    if (window.confirm('Reset all family tree data to original Family Atlas sample dataset?')) {
      const fresh = readBackup(JSON.stringify({members: INITIAL_MEMBERS, relationships: INITIAL_RELATIONSHIPS, focusMemberId:'sarah-johnson-1891'}), INITIAL_MEMBERS);
      setMembers(fresh.members);
      setRelationships(fresh.relationships);
      setFocusMemberId(fresh.focusMemberId);
      setSelectedMemberId(fresh.focusMemberId);
      setCanSave(true);
      setTransform({ x: 0, y: 0, k: 0.92 });
    }
  };

  // Export JSON
  const exportDataJSON = () => {
    const data = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      focusMemberId,
      members,
      relationships
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family_atlas_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON
  const importDataJSON = (jsonString) => {
    try {
      const backup = readBackup(jsonString, INITIAL_MEMBERS);
      if (!window.confirm(`Replace this tree with ${backup.members.length} members and ${backup.relationships.length} relationships from your backup?`)) return;
      setMembers(backup.members);
      setRelationships(backup.relationships);
      setFocusMemberId(backup.focusMemberId);
      setSelectedMemberId(backup.focusMemberId);
      setHoveredMemberId(null);
      setSearchQuery('');
      setActiveBranchFilter('all');
      setActiveModal(null);
      setModalTargetMemberId(null);
      setTransform({ x: 0, y: 0, k: 0.92 });
      setCanSave(true);
    } catch (e) {
      alert('Import not applied. ' + e.message);
    }
  };

  // Find relationships for current selected member
  const getMemberRelations = (memberId) => {
    if (!memberId) return { parents: [], spouses: [], siblings: [], children: [] };
    
    // Parents: relationships where 'from' is parent and 'to' is memberId with parent-child
    const parents = relationships
      .filter(r => r.to === memberId && (r.type === 'parent-child' || r.type === 'parent'))
      .map(r => getMember(r.from))
      .filter(Boolean);

    // Children: relationships where 'from' is memberId and 'to' is child with parent-child
    const children = relationships
      .filter(r => r.from === memberId && (r.type === 'parent-child' || r.type === 'parent'))
      .map(r => getMember(r.to))
      .filter(Boolean);

    // Spouses: marriage relationships
    const spouses = relationships
      .filter(r => (r.from === memberId || r.to === memberId) && (r.type === 'marriage' || r.type === 'partner'))
      .map(r => getMember(r.from === memberId ? r.to : r.from))
      .filter(Boolean);

    // Siblings: direct sibling links or sharing same parents
    const directSiblings = relationships
      .filter(r => (r.from === memberId || r.to === memberId) && r.type === 'sibling')
      .map(r => getMember(r.from === memberId ? r.to : r.from))
      .filter(Boolean);

    const parentIds = new Set(parents.map(p => p.id));
    const sharedParentSiblings = relationships
      .filter(r => parentIds.has(r.from) && r.to !== memberId && (r.type === 'parent-child' || r.type === 'parent'))
      .map(r => getMember(r.to))
      .filter(Boolean);

    const uniqueSiblings = Array.from(new Set([...directSiblings, ...sharedParentSiblings].map(s => s.id)))
      .map(id => getMember(id))
      .filter(Boolean);

    return { parents, spouses, siblings: uniqueSiblings, children };
  };

  return (
    <FamilyContext.Provider value={{
      members,
      relationships,
      layout,
      focusMemberId,
      setFocusPerson,
      selectedMemberId,
      selectMember,
      selectedMember: getMember(selectedMemberId) || getMember(focusMemberId) || members[0],
      hoveredMemberId,
      setHoveredMemberId,
      searchQuery,
      setSearchQuery,
      activeBranchFilter,
      setActiveBranchFilter,
      transform,
      setTransform,
      activeModal,
      setActiveModal,
      modalTargetMemberId,
      setModalTargetMemberId,
      addMember,
      updateMember,
      deleteMember,
      addRelationship,
      resetToDefaultData,
      exportDataJSON,
      importDataJSON,
      storageMessage,
      getMember,
      getMemberRelations
    }}>
      {children}
    </FamilyContext.Provider>
  );
};
