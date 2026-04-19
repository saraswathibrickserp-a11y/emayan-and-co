
import React from 'react';
import { Modal } from './Modal';

interface ShortcutHelpModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const ShortcutRow: React.FC<{ label: string; keys: string[] }> = ({ label, keys }) => (
    <div className="flex justify-between items-center py-2 border-b border-border dark:border-dark-border last:border-0">
        <span className="text-sm font-medium text-text-primary dark:text-dark-text-primary">{label}</span>
        <div className="flex gap-1">
            {keys.map((k, i) => (
                <kbd key={i} className="px-2 py-1 bg-gray-100 dark:bg-dark-content-area border border-border dark:border-dark-border rounded-md text-xs font-mono font-bold shadow-sm">
                    {k}
                </kbd>
            ))}
        </div>
    </div>
);

export const ShortcutHelpModal: React.FC<ShortcutHelpModalProps> = ({ isOpen, onClose }) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const mod = isMac ? '⌘' : 'Ctrl';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Keyboard Shortcuts"
            size="lg"
            footer={<button onClick={onClose} className="bg-primary text-white font-semibold py-2 px-6 rounded-lg">Got it</button>}
        >
            <div className="space-y-6">
                <section>
                    <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-3">Actions</h3>
                    <ShortcutRow label="Global Search" keys={[mod, 'K']} />
                    <ShortcutRow label="Add New Entry" keys={[mod, 'N']} />
                    <ShortcutRow label="Save / Submit Form" keys={[mod, 'Enter']} />
                    <ShortcutRow label="Undo Action" keys={[mod, 'Z']} />
                    <ShortcutRow label="Redo Action" keys={[mod, 'Shift', 'Z']} />
                    <ShortcutRow label="Close Modal / Dropdown" keys={['Esc']} />
                    <ShortcutRow label="Shortcut Cheat Sheet" keys={['?']} />
                </section>

                <section>
                    <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-3">Form Navigation</h3>
                    <ShortcutRow label="Next Field" keys={['Enter']} />
                    <ShortcutRow label="Previous Field" keys={['Shift', 'Enter']} />
                </section>
            </div>
        </Modal>
    );
};
