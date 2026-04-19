import React, { useState, useMemo } from 'react';
import { Modal } from '../../components/Modal';
import { Attachment, GovAppStateHook } from '../types';
import { Spinner } from '../../components/Spinner';
import { ConfirmationModal } from '../../components/ConfirmationModal';

interface DocumentPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    // FIX: Renamed 'document' to 'doc' to avoid shadowing the global 'document' object.
    doc: Attachment;
    appState: GovAppStateHook;
}

const mimeToExtension: Record<string, string> = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/msword': 'doc', 'text/plain': 'txt', 'text/csv': 'csv',
};

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ isOpen, onClose, doc, appState }) => {
    const { deleteDocument } = appState;
    const [isLoading, setIsLoading] = useState(true);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = doc.file_content;
        const extension = mimeToExtension[doc.file_type] || 'bin';
        const fileName = `${doc.document_name}.${extension}`;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDelete = () => {
        deleteDocument(doc.id);
        setIsConfirmDeleteOpen(false);
        onClose();
    };

    const canPreview = useMemo(() => {
        return doc.file_type.startsWith('image/') || doc.file_type === 'application/pdf' || doc.file_type.startsWith('text/');
    }, [doc.file_type]);
    
    const textContent = useMemo(() => {
        if (doc.file_type.startsWith('text/')) {
            try {
                const base64 = doc.file_content.split(',')[1];
                return atob(base64);
            } catch (e) {
                console.error("Error decoding text file:", e);
                return "Error: Could not decode file content.";
            }
        }
        return null;
    }, [doc]);

    const footer = (
        <>
            <button onClick={onClose} className="bg-gray-200 dark:bg-gray-700 font-medium px-4 py-2 rounded-lg">Close</button>
            <button onClick={() => setIsConfirmDeleteOpen(true)} className="border border-red-500 text-red-500 font-semibold py-2 px-4 rounded-lg hover:bg-red-500/10">Delete</button>
            <button onClick={handleDownload} className="bg-white dark:bg-dark-card border border-gray-400 dark:border-gray-600 font-semibold py-2 px-4 rounded-lg">Download</button>
        </>
    );

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={doc.document_name} size="5xl" footer={footer}>
                <div className="relative h-[70vh] bg-gray-100 dark:bg-black rounded-lg flex items-center justify-center overflow-hidden">
                    {isLoading && <Spinner className="h-10 w-10 text-gov-orange" />}
                    
                    {canPreview ? (
                        <>
                            {doc.file_type.startsWith('image/') && (
                                <img src={doc.file_content} alt={doc.document_name} className="max-h-full max-w-full object-contain" onLoad={() => setIsLoading(false)} />
                            )}
                            {doc.file_type === 'application/pdf' && (
                                <iframe src={doc.file_content} className={`w-full h-full border-0 transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`} title="PDF Preview" onLoad={() => setIsLoading(false)} />
                            )}
                            {textContent && (
                                <pre className="w-full h-full p-4 overflow-auto text-sm whitespace-pre-wrap">{textContent}</pre>
                            )}
                        </>
                    ) : (
                        <div className="text-center text-gov-grey">
                            <p className="font-semibold text-lg">Preview not available for this file type.</p>
                            <p className="text-sm">({doc.file_type})</p>
                            <button onClick={handleDownload} className="mt-4 bg-gov-orange text-white font-semibold py-2 px-4 rounded-lg">
                                Download Instead
                            </button>
                        </div>
                    )}
                </div>
            </Modal>
            {isConfirmDeleteOpen && (
                <ConfirmationModal isOpen={isConfirmDeleteOpen} onClose={() => setIsConfirmDeleteOpen(false)} onConfirm={handleDelete} title="Confirm Deletion" variant="destructive" confirmText="Delete">
                    <p>Are you sure you want to delete the document "{doc.document_name}"?</p>
                </ConfirmationModal>
            )}
        </>
    );
};