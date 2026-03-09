import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { format, addDays, subDays } from 'date-fns';
import { unifiedService, Task } from '../src/lib/unifiedClient';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function TasksScreen() {
    const [currentDayIndex, setCurrentDayIndex] = useState(0); // 0 = Monday, 6 = Sunday
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadTasks();
    }, [currentDayIndex]);

    const loadTasks = async () => {
        try {
            setLoading(true);
            const currentDay = DAYS_OF_WEEK[currentDayIndex];
            const tasksData = await unifiedService.getTasksForDate('demo_user', currentDay);
            setTasks(tasksData);
        } catch (error) {
            console.error('Error loading tasks:', error);
            Alert.alert('Error', 'Failed to load tasks');
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadTasks();
        setRefreshing(false);
    };

    const handleToggleTask = async (taskId: string) => {
        try {
            await unifiedService.toggleTask(taskId, 'demo_user');
            // Update local state
            setTasks(prev =>
                prev.map(task =>
                    task.id === taskId
                        ? { ...task, completed: !task.completed }
                        : task
                )
            );
        } catch (error) {
            console.error('Error toggling task:', error);
            Alert.alert('Error', 'Failed to update task');
        }
    };

    const goToPreviousDay = () => {
        setCurrentDayIndex(prev => (prev === 0 ? 6 : prev - 1));
    };

    const goToNextDay = () => {
        setCurrentDayIndex(prev => (prev === 6 ? 0 : prev + 1));
    };

    const renderTask = ({ item }: { item: Task }) => (
        <TouchableOpacity
            style={styles.taskCard}
            onPress={() => handleToggleTask(item.id)}
            activeOpacity={0.7}
        >
            <View style={styles.taskRow}>
                <MaterialIcons
                    name={item.completed ? 'check-circle' : 'radio-button-unchecked'}
                    size={24}
                    color={item.completed ? '#4CAF50' : '#CCC'}
                    style={styles.checkbox}
                />
                <View style={styles.taskContent}>
                    <Text style={[styles.taskText, item.completed && styles.completed]}>
                        {item.title}
                    </Text>
                    {item.description && (
                        <Text style={styles.taskDescription}>{item.description}</Text>
                    )}
                    <View style={styles.taskMeta}>
                        {item.time && (
                            <View style={styles.metaItem}>
                                <MaterialIcons name="schedule" size={14} color="#999" />
                                <Text style={styles.metaText}>{item.time}</Text>
                            </View>
                        )}
                        {item.duration_minutes && (
                            <View style={styles.metaItem}>
                                <MaterialIcons name="timer" size={14} color="#999" />
                                <Text style={styles.metaText}>{item.duration_minutes} min</Text>
                            </View>
                        )}
                        {item.recurrence === 'daily' && (
                            <View style={styles.metaItem}>
                                <MaterialIcons name="loop" size={14} color="#999" />
                                <Text style={styles.metaText}>Daily</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <MaterialIcons name="check-circle-outline" size={64} color="#CCC" />
            <Text style={styles.emptyText}>No tasks for {DAYS_OF_WEEK[currentDayIndex]}</Text>
            <Text style={styles.emptySubtext}>Add tasks from the chat screen</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header with day navigation */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <MaterialIcons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>

                <View style={styles.dayNavigation}>
                    <TouchableOpacity onPress={goToPreviousDay} style={styles.navButton}>
                        <MaterialIcons name="chevron-left" size={28} color="#333" />
                    </TouchableOpacity>

                    <View style={styles.dayInfo}>
                        <Text style={styles.dayName}>{DAYS_OF_WEEK[currentDayIndex]}</Text>
                    </View>

                    <TouchableOpacity onPress={goToNextDay} style={styles.navButton}>
                        <MaterialIcons name="chevron-right" size={28} color="#333" />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => router.push('/goals')}>
                    <MaterialIcons name="flag" size={24} color="#333" />
                </TouchableOpacity>
            </View>

            {/* Tasks List */}
            {loading ? (
                <View style={styles.loader}>
                    <ActivityIndicator size="large" color="#2D3436" />
                </View>
            ) : (
                <FlatList
                    data={tasks}
                    renderItem={renderTask}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={renderEmptyState}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
    },
    dayNavigation: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    navButton: {
        padding: 4,
    },
    dayInfo: {
        alignItems: 'center',
        minWidth: 120,
    },
    dayName: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
    },
    listContent: {
        padding: 20,
        flexGrow: 1,
    },
    taskCard: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#EEE',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    taskRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    checkbox: {
        marginRight: 12,
        marginTop: 2,
    },
    taskContent: {
        flex: 1,
    },
    taskText: {
        fontSize: 16,
        color: '#333',
        lineHeight: 22,
        fontWeight: '500',
    },
    completed: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    taskDescription: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    taskMeta: {
        flexDirection: 'row',
        marginTop: 8,
        gap: 16,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#999',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 8,
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
