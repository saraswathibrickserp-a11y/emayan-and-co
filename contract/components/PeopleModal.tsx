import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Person } from '../types';
import { ConfirmationModal } from '../../components/ConfirmationModal';

interface PeopleModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
}

const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

export const PeopleModal: React.FC<PeopleModalProps> = ({ isOpen, onClose, appState }) => {
    const { state, addPerson, updatePerson, deletePeople } = appState;
    const [name, setName] = useState('');
    const [role, setRole] = useState('');
    const [editingPerson, setEditingPerson] = useState<Person | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;
        setIsSaving(true);
        setTimeout(() => {
            if (editingPerson) {
                updatePerson({ ...editingPerson, name, role });
            } else {
                addPerson({ name, role });
            }
            setIsSaving(false);
            setName('');
            setRole('');
            setEditingPerson(null);
        }, 300);
    };

    const handleEdit = (person: Person) => {
        setEditingPerson(person);
        setName(person.name);
        setRole(person.role);
    };
    
    const cancelEdit = () => {
        setEditingPerson(null);
        setName('');
        setRole('');
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-gov-black border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gov-orange/50";

    return (
        <>
        <Modal isOpen={isOpen} onClose={onClose} title="Manage People" size="2xl"
            footer={<button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Done</button>}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[50vh]">
                {/* Form Section */}
                <div className="space-y-4">
                    <h3 className="font-semibold">{editingPerson ? 'Edit Person' : 'Add New Person'}</h3>
                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div><label>Name*</label><input value={name} onChange={e => setName(e.target.value)} className={inputClasses} required/></div>
                        <div><label>Role/Designation</label><input value={role} onChange={e => setRole(e.target.value)} className={inputClasses}/></div>
                        <div className="flex gap-2">
                             <button type="submit" disabled={isSaving} className="w-full bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg min-w-[100px]">
                                {isSaving ? <Spinner/> : editingPerson ? 'Save Changes' : 'Add'}
                            </button>
                            {editingPerson && <button type="button" onClick={cancelEdit} className="w-full bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>}
                        </div>
                    </form>
                </div>
                {/* List Section */}
                <div className="overflow-y-auto border rounded-lg p-2">
                    {state.people.map(person => (
                        <div key={person.id} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/50">
                            <div>
                                <p className="font-medium">{person.name}</p>
                                <p className="text-xs text-gov-grey">{person.role}</p>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => handleEdit(person)} className="p-1.5 rounded-full hover:bg-gov-orange/10"><EditIcon/></button>
                                <button onClick={() => setConfirmDeleteId(person.id)} className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10"><TrashIcon/></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </Modal>
        {confirmDeleteId && <ConfirmationModal isOpen={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} onConfirm={() => {deletePeople([confirmDeleteId]); setConfirmDeleteId(null);}} title="Confirm Delete" variant="destructive" confirmText="Delete"><p>Delete this person? This cannot be undone.</p></ConfirmationModal>}
        </>
    );
};