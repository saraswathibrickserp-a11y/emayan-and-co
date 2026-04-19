import { useState, useEffect } from 'react';

/**
 * Returns the endValue immediately to disable number-increasing animations.
 * Keeps the signature compatible with existing components.
 */
export const useCountUp = (endValue: number, _duration: number = 1500): number => {
    return endValue;
};