import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius } from '../theme/colors';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'ghost';
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
    title,
    onPress,
    variant = 'primary',
    loading = false,
    disabled = false,
    style,
}) => {
    const buttonStyle: ViewStyle = {
        ...styles.button,
        backgroundColor: variant === 'primary' ? '#2D3436' : variant === 'secondary' ? colors.light.surface : 'transparent',
        ...(variant === 'secondary' && { borderWidth: 2, borderColor: '#E0E0E0' }),
        ...(disabled && styles.disabled),
    };

    const textStyle: TextStyle = {
        ...styles.buttonText,
        color: variant === 'primary' ? '#FFFFFF' : variant === 'secondary' ? colors.light.textPrimary : colors.light.primary,
    };

    return (
        <TouchableOpacity
            style={[buttonStyle, style]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.7}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : colors.light.primary} />
            ) : (
                <Text style={textStyle}>{title}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        height: 54,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
    },
    buttonText: {
        fontSize: 17,
        fontWeight: '600',
        letterSpacing: 0.3,
    },
    disabled: {
        opacity: 0.5,
    },
});
