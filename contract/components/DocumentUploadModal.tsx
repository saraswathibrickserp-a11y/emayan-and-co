import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { GovAppStateHook, Project, Attachment, AttachmentOwner } from '../types';
import { DOCUMENT_CATEGORIES } from '../constants';
import { toast } from '../utils/toast';
import { motion } from 'framer-motion';

interface DocumentUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    appState: GovAppStateHook;
    project: Project;
    documentToEdit?: Attachment | null;
}

const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
});

type FileToUpload = {
    id: string;
    file: File;
    name: string;
    status: 'pending' | 'uploading' | 'done';
};

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({ isOpen, onClose, appState, project, documentToEdit }) => {
    const { addDocuments, updateDocument } = appState;
    const [filesToUpload, setFilesToUpload] = useState<FileToUpload[]>([]);
    const [category, setCategory] = useState(DOCUMENT_CATEGORIES[0]);
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            setFilesToUpload([]);
            setCategory(DOCUMENT_CATEGORIES[0]);
            setNotes('');
        }
    }, [isOpen]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(e.target.files || []);
        if (selectedFiles.length === 0) return;

        const newFiles = selectedFiles.map((file: File) => {
            if (file.size > 25 * 1024 * 1024) { // 25MB limit
                toast(`File "${file.name}" exceeds 25MB limit.`, 'error');
                return null;
            }
            return {
                id: `file_${Date.now()}_${Math.random()}`,
                file,
                name: file.name.replace(/\.[^/.]+$/, ""),
                status: 'pending' as const,
            };
        }).filter(Boolean) as FileToUpload[];
        
        setFilesToUpload(prev => [...prev, ...newFiles]);
    };
    
    const updateFileName = (id: string, newName: string) => {
        setFilesToUpload(prev => prev.map(f => f.id === id ? { ...f, name: newName } : f));
    };

    const removeFile = (id: string) => {
        setFilesToUpload(prev => prev.filter(f => f.id !== id));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (filesToUpload.length === 0) {
            toast('Please select at least one file to upload.', 'warning');
            return;
        }
        setIsSaving(true);
        
        const documentsToAdd: Omit<Attachment, 'id' | 'uploaded_at' | 'uploaded_by'>[] = [];
        
        for (const fileObj of filesToUpload) {
            setFilesToUpload(p => p.map(f => f.id === fileObj.id ? {...f, status: 'uploading'} : f));
            try {
                const file_content = await fileToBase64(fileObj.file);
                documentsToAdd.push({
                    project_id: project.id,
                    owner_type: AttachmentOwner.PROJECT,
                    owner_id: project.id,
                    file_content,
                    file_type: fileObj.file.type,
                    document_name: fileObj.name,
                    category,
                    notes,
                    metadata: { size: fileObj.file.size }
                });
                setFilesToUpload(p => p.map(f => f.id === fileObj.id ? {...f, status: 'done'} : f));
            } catch (error) {
                toast(`Failed to process file: ${fileObj.file.name}`, 'error');
            }
        }
        
        if (documentsToAdd.length > 0) {
            addDocuments(documentsToAdd);
        }

        setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const inputClasses = "w-full text-sm bg-white dark:bg-dark-card border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Upload Documents" size="3xl"
            footer={<>
                <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Cancel</button>
                <button type="submit" form="doc-form" disabled={isSaving || filesToUpload.length === 0} className="bg-gradient-to-r from-gov-orange to-gov-black text-white font-semibold py-2 px-4 rounded-lg min-w-[120px] disabled:opacity-50">
                    {isSaving ? <Spinner /> : `Upload ${filesToUpload.length} File(s)`}
                </button>
            </>}
        >
            <form id="doc-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="text-sm font-medium">Files*</label>
                    <input type="file" multiple onChange={handleFileChange} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-gov-orange/10 file:text-gov-orange hover:file:bg-gov-orange/20" />
                </div>

                {filesToUpload.length > 0 &&
                    <div className="space-y-3 max-h-64 overflow-y-auto border rounded-lg p-3">
                        {filesToUpload.map(f => (
                            <div key={f.id} className="flex items-center gap-3">
                                <input value={f.name} onChange={e => updateFileName(f.id, e.target.value)} className={inputClasses} />
                                <span className="text-xs text-gov-grey whitespace-nowrap">.{f.file.name.split('.').pop()}</span>
                                <button type="button" onClick={() => removeFile(f.id)} className="text-red-500 hover:text-red-700 p-1">&times;</button>
                            </div>
                        ))}
                    </div>
                }

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium">Category</label>
                        <select value={category} onChange={e => setCategory(e.target.value)} className={inputClasses}>
                            {DOCUMENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="text-sm font-medium">Notes (applies to all files in this batch)</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={inputClasses} />
                </div>
            </form>
        </Modal>
    );
};