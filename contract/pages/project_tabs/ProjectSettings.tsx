import React from 'react';
import { Project } from '../../types';
import { Card } from '../../../components/Card';

interface ProjectSettingsProps {
    project: Project;
}

export const ProjectSettings: React.FC<ProjectSettingsProps> = ({ project }) => {
    return (
        <Card title={`Settings for ${project.name}`}>
            <p>Project-specific settings will be configured here.</p>
        </Card>
    );
};