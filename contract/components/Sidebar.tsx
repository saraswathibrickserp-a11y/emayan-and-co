
import React from 'react';
import { motion } from 'framer-motion';
import { GOV_NAV_ITEMS } from '../constants';
import { GovPage } from '../types';

interface SidebarProps {
    activePage: GovPage;
    setActivePage: (page: GovPage) => void;
}

const Logo: React.FC = () => (
    <div className="flex items-center justify-center h-24 flex-shrink-0 px-4">
        <div className="text-2xl font-display font-bold text-center tracking-wide">
            <span className="text-gov-black dark:text-white">Contract</span>
            <span className="text-gov-orange">Works</span>
        </div>
    </div>
);

export const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage }) => {
    return (
        <aside className="hidden md:flex w-64 bg-sidebar dark:bg-dark-sidebar text-gov-grey dark:text-gray-400 flex-shrink-0 flex-col border-r border-gray-200 dark:border-transparent shadow-sm dark:shadow-2xl">
            <Logo />
            <nav className="flex-1 px-4">
                 <ul className="space-y-2">
                    {GOV_NAV_ITEMS.map(({ name, icon: Icon }) => (
                        <li key={name} className="relative">
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setActivePage(name);
                                }}
                                className={`flex items-center px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-200 group relative ${
                                    activePage === name
                                        ? 'bg-gov-orange/10 dark:bg-gov-orange/20 text-gov-orange dark:text-white shadow-sm dark:shadow-lg'
                                        : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gov-grey dark:text-gray-400 hover:text-gov-black dark:hover:text-white'
                                }`}
                            >
                                {activePage === name && (
                                    <motion.span
                                        layoutId="active-gov-nav-indicator"
                                        className="absolute left-0 top-0 h-full w-1 bg-gov-orange shadow-[0_0_15px] shadow-gov-orange/50 dark:shadow-gov-orange rounded-r-full"
                                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                                    />
                                )}
                                <Icon className="w-5 h-5 mr-4" />
                                <span>{name}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="p-4 border-t border-gray-200 dark:border-white/10">
               <div className="text-xs text-center text-gray-400 dark:text-gray-500">
                   Contract Works v1.0
               </div>
            </div>
        </aside>
    );
};
