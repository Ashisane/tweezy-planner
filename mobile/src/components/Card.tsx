import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, shadows } from '../theme/colors';

interface CardProps {
    children: React.ReactNode;
    style?: ViewStyle;
    neumorphic?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, style, neumorphic = true }) => {
    return (
        <View style={[
            styles.card,
            neumorphic && shadows.sm,
            style
        ]}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.light.surface,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
});
