export const roundHours = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const formatHours = (value) => `${roundHours(value)}h`;

export const formatTotalHours = (value) => `${Math.round((Number(value) || 0) * 10) / 10}h`;
