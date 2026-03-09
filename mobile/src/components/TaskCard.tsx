import React, { useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Pressable,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface TaskCardProps {
    task: {
        id: string;
        title: string;
        description?: string;
        time?: string;
        duration_minutes?: number;
        recurrence?: string;
        completed: boolean;
    };
    onToggle: (id: string) => void;
    onDelete: (id: string) => void;
}

const LONG_PRESS_DURATION = 800; // ms to hold for delete

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, onDelete }) => {
    const deleteProgress = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
        // Start the delete animation
        Animated.parallel([
            Animated.timing(deleteProgress, {
                toValue: 1,
                duration: LONG_PRESS_DURATION,
                useNativeDriver: false,
            }),
            Animated.timing(scaleAnim, {
                toValue: 0.98,
                duration: 100,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const handlePressOut = () => {
        // Cancel the animation
        deleteProgress.stopAnimation((value) => {
            if (value >= 0.95) {
                // Complete - trigger delete
                onDelete(task.id);
            }
            // Reset animations
            Animated.parallel([
                Animated.timing(deleteProgress, {
                    toValue: 0,
                    duration: 150,
                    useNativeDriver: false,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1,
                    duration: 100,
                    useNativeDriver: true,
                }),
            ]).start();
        });
    };

    const handlePress = () => {
        onToggle(task.id);
    };

    // Interpolate background color from white to red
    const backgroundColor = deleteProgress.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: ['#FFFFFF', '#FFEBEE', '#EF5350'],
    });

    // Interpolate border color
    const borderColor = deleteProgress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: ['#EEE', '#FFCDD2', '#E53935'],
    });

    return (
        <Animated.View
            style={[
                styles.cardContainer,
                {
                    backgroundColor,
                    borderColor,
                    transform: [{ scale: scaleAnim }],
                },
            ]}
        >
            <Pressable
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                delayLongPress={LONG_PRESS_DURATION}
                style={styles.pressable}
            >
                <View style={styles.taskRow}>
                    <View style={[
                        styles.checkbox,
                        task.completed && styles.checkboxCompleted
                    ]}>
                        {task.completed && (
                            <MaterialIcons name="check" size={16} color="#FFF" />
                        )}
                    </View>
                    <View style={styles.taskContent}>
                        <Text style={[
                            styles.taskText,
                            task.completed && styles.taskTextCompleted
                        ]}>
                            {task.title}
                        </Text>
                        {task.description && (
                            <Text style={styles.taskDescription}>{task.description}</Text>
                        )}
                        <View style={styles.taskMeta}>
                            {task.time && (
                                <View style={styles.metaItem}>
                                    <MaterialIcons name="schedule" size={14} color="#999" />
                                    <Text style={styles.metaText}>{task.time}</Text>
                                </View>
                            )}
                            {task.duration_minutes && (
                                <View style={styles.metaItem}>
                                    <MaterialIcons name="timer" size={14} color="#999" />
                                    <Text style={styles.metaText}>{task.duration_minutes} min</Text>
                                </View>
                            )}
                            {task.recurrence === 'daily' && (
                                <View style={styles.metaItem}>
                                    <MaterialIcons name="repeat" size={14} color="#999" />
                                    <Text style={styles.metaText}>Daily</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>

                {/* Delete hint - shows when holding */}
                <Animated.View
                    style={[
                        styles.deleteHint,
                        { opacity: deleteProgress }
                    ]}
                >
                    <MaterialIcons name="delete" size={20} color="#FFF" />
                    <Text style={styles.deleteHintText}>Release to delete</Text>
                </Animated.View>
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    cardContainer: {
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
        overflow: 'hidden',
    },
    pressable: {
        padding: 16,
    },
    taskRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#DDD',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxCompleted: {
        backgroundColor: '#2D3436',
        borderColor: '#2D3436',
    },
    taskContent: {
        flex: 1,
    },
    taskText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
        fontFamily: 'NunitoSans',
    },
    taskTextCompleted: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    taskDescription: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
        fontFamily: 'NunitoSans',
    },
    taskMeta: {
        flexDirection: 'row',
        marginTop: 8,
        flexWrap: 'wrap',
        gap: 12,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#999',
        fontFamily: 'NunitoSans',
    },
    deleteHint: {
        position: 'absolute',
        right: 16,
        top: '50%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    deleteHintText: {
        fontSize: 12,
        color: '#FFF',
        fontWeight: '600',
    },
});
