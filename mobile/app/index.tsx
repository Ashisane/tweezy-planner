import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    TouchableOpacity,
    Pressable,
    Animated,
    ActivityIndicator,
    RefreshControl,
    Dimensions,
    NativeScrollEvent,
    NativeSyntheticEvent,
} from 'react-native';
import * as Font from 'expo-font';
import * as Haptics from 'expo-haptics';
import { MaterialIcons } from '@expo/vector-icons';
import { Button } from '../src/components/Button';
import { VoiceButton } from '../src/components/VoiceButton';
import { Toast } from '../src/components/Toast';
import { TaskCard } from '../src/components/TaskCard';
import axios from 'axios';
import Constants from 'expo-constants';
import { colors, spacing, borderRadius } from '../src/theme/colors';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://192.168.1.6:8000';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SCREEN_WIDTH = Dimensions.get('window').width;
const TASK_VIEWS = ['Daily', 'Weekly', 'Monthly'] as const;
type TaskViewType = typeof TASK_VIEWS[number];

export default function ChatScreen() {
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [fontsLoaded, setFontsLoaded] = useState(false);

    // Task view type (Daily/Weekly/Monthly)
    const [taskViewType, setTaskViewType] = useState<TaskViewType>('Weekly');

    // Toast state
    const [toast, setToast] = useState({ visible: false, message: '', type: 'success' as const });

    // Tasks state
    const [currentDayIndex, setCurrentDayIndex] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1); // 0 = Monday
    const [tasksByDay, setTasksByDay] = useState<Record<number, any[]>>({});
    const [dailyTasks, setDailyTasks] = useState<any[]>([]);
    const [tasksLoading, setTasksLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const scrollRef = useRef<ScrollView>(null);

    useEffect(() => {
        async function loadFonts() {
            await Font.loadAsync({
                'MuseoModerno-Bold': require('../assets/fonts/MuseoModerno/static/MuseoModerno-Bold.ttf'),
                'NunitoSans': require('../assets/fonts/Nunito_Sans/NunitoSans.ttf'),
            });
            setFontsLoaded(true);
        }
        loadFonts();
    }, []);

    useEffect(() => {
        if (fontsLoaded) {
            loadTasks();
        }
    }, [currentDayIndex, taskViewType, fontsLoaded]);

    const loadTasks = async () => {
        try {
            setTasksLoading(true);

            if (taskViewType === 'Daily') {
                // Load today's date-specific tasks
                const today = new Date().toISOString().split('T')[0]; // "2026-02-08"
                const response = await axios.get(`${API_BASE_URL}/api/tasks/daily`, {
                    params: {
                        user_id: 'demo_user',
                        date_str: today,
                        include_completed: false
                    }
                });
                setDailyTasks(response.data?.tasks || []);
            } else if (taskViewType === 'Weekly') {
                // Load day-of-week tasks
                const day = DAYS[currentDayIndex];
                const response = await axios.get(`${API_BASE_URL}/api/tasks/weekly`, {
                    params: {
                        user_id: 'demo_user',
                        day: day,
                        include_completed: false
                    }
                });
                if (response.data?.tasks) {
                    setTasksByDay(prev => ({
                        ...prev,
                        [currentDayIndex]: response.data.tasks
                    }));
                } else {
                    setTasksByDay(prev => ({
                        ...prev,
                        [currentDayIndex]: []
                    }));
                }
            }
            // Monthly view placeholder - leave empty for now
        } catch (error) {
            console.error('Error loading tasks:', error);
            if (taskViewType === 'Daily') {
                setDailyTasks([]);
            } else {
                setTasksByDay(prev => ({
                    ...prev,
                    [currentDayIndex]: []
                }));
            }
        } finally {
            setTasksLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadTasks();
        setRefreshing(false);
    };

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
        setToast({ visible: true, message, type });
        setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2500);
    };

    const handleSend = async (message: string) => {
        if (!message.trim()) return;

        setLoading(true);
        try {
            const response = await axios.post(`${API_BASE_URL}/unified/`, {
                message: message,
                user_id: 'demo_user',
                is_paid_user: false
            });

            const result = response.data;

            // Show toast instead of alert
            showToast(result.message || 'Done!', 'success');
            setInput('');

            // Reload tasks to show new ones
            await loadTasks();
        } catch (error: any) {
            console.error('Error:', error);
            showToast(error.response?.data?.detail || 'Failed to send message', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleTask = async (taskId: string) => {
        try {
            const tasks = tasksByDay[currentDayIndex] || [];
            const task = tasks.find(t => t.id === taskId);
            if (!task) return;

            const updatedCompleted = !task.completed;

            // Optimistic update
            const updatedTasks = tasks.map(t =>
                t.id === taskId ? { ...t, completed: updatedCompleted } : t
            );

            setTasksByDay(prev => ({
                ...prev,
                [currentDayIndex]: updatedTasks
            }));

            // DIRECT API CALL - NO LLM
            await axios.patch(`${API_BASE_URL}/api/tasks/${taskId}`, {
                completed: updatedCompleted
            });
        } catch (error) {
            console.error('Error toggling task:', error);
            await loadTasks();
            showToast('Failed to update task', 'error');
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        try {
            // Haptic feedback
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

            // Remove from local state immediately
            if (taskViewType === 'Daily') {
                setDailyTasks(prev => prev.filter(t => t.id !== taskId));
            } else {
                setTasksByDay(prev => ({
                    ...prev,
                    [currentDayIndex]: (prev[currentDayIndex] || []).filter(t => t.id !== taskId)
                }));
            }

            // Delete via API
            await axios.delete(`${API_BASE_URL}/api/tasks/${taskId}`);
            showToast('Task deleted', 'success');
        } catch (error) {
            console.error('Error deleting task:', error);
            await loadTasks(); // Revert on error
            showToast('Failed to delete task', 'error');
        }
    };

    const handleVoiceTranscription = (text: string) => {
        setInput(text);
        handleSend(text);
    };

    const handleVoiceError = (error: string) => {
        showToast(error, 'error');
    };

    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        const dayIndex = Math.round(offsetX / SCREEN_WIDTH);
        if (dayIndex !== currentDayIndex && dayIndex >= 0 && dayIndex < 7) {
            setCurrentDayIndex(dayIndex);
        }
    };

    const scrollToDay = (index: number) => {
        setCurrentDayIndex(index);
        scrollRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: true });
    };

    const goToPreviousDay = () => {
        const newIndex = currentDayIndex === 0 ? 6 : currentDayIndex - 1;
        scrollToDay(newIndex);
    };

    const goToNextDay = () => {
        const newIndex = currentDayIndex === 6 ? 0 : currentDayIndex + 1;
        scrollToDay(newIndex);
    };

    if (!fontsLoaded) {
        return null;
    }

    const currentTasks = taskViewType === 'Daily'
        ? dailyTasks
        : (tasksByDay[currentDayIndex] || []);

    return (
        <>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
            <Toast visible={toast.visible} message={toast.message} type={toast.type} />

            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                {/* Task Type Selector */}
                <View style={styles.taskTypeSelector}>
                    {TASK_VIEWS.map((viewType) => (
                        <TouchableOpacity
                            key={viewType}
                            style={[
                                styles.taskTypeButton,
                                taskViewType === viewType && styles.taskTypeButtonActive
                            ]}
                            onPress={() => setTaskViewType(viewType)}
                        >
                            <Text style={[
                                styles.taskTypeText,
                                taskViewType === viewType && styles.taskTypeTextActive
                            ]}>
                                {viewType}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Day Navigation Header - Only show for Weekly view */}
                {taskViewType === 'Weekly' && (
                    <View style={styles.dayHeader}>
                        <TouchableOpacity onPress={goToPreviousDay} style={styles.navButton}>
                            <MaterialIcons name="chevron-left" size={28} color="#333" />
                        </TouchableOpacity>

                        <View style={styles.dayInfo}>
                            <Text style={styles.dayName}>{DAYS[currentDayIndex]}</Text>
                        </View>

                        <TouchableOpacity onPress={goToNextDay} style={styles.navButton}>
                            <MaterialIcons name="chevron-right" size={28} color="#333" />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Daily View Header */}
                {taskViewType === 'Daily' && (
                    <View style={styles.dayHeader}>
                        <View style={styles.dayInfo}>
                            <Text style={styles.dayName}>Today's Tasks</Text>
                            <Text style={styles.dateSubtitle}>
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    month: 'short',
                                    day: 'numeric'
                                })}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Monthly View Header (placeholder) */}
                {taskViewType === 'Monthly' && (
                    <View style={styles.dayHeader}>
                        <View style={styles.dayInfo}>
                            <Text style={styles.dayName}>Monthly Goals</Text>
                            <Text style={styles.dateSubtitle}>Coming soon</Text>
                        </View>
                    </View>
                )}

                {/* Swipeable Days Container */}
                <ScrollView
                    ref={scrollRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleScroll}
                    scrollEventThrottle={16}
                    style={styles.daysContainer}
                >
                    {DAYS.map((day, index) => {
                        const tasks = tasksByDay[index] || [];
                        const isCurrentDay = index === currentDayIndex;

                        return (
                            <View key={day} style={styles.dayPage}>
                                <ScrollView
                                    style={styles.scrollView}
                                    contentContainerStyle={styles.scrollContent}
                                    refreshControl={
                                        isCurrentDay ? (
                                            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                                        ) : undefined
                                    }
                                >
                                    {tasksLoading && isCurrentDay ? (
                                        <View style={styles.loader}>
                                            <ActivityIndicator size="large" color="#2D3436" />
                                        </View>
                                    ) : tasks.length > 0 ? (
                                        tasks.map((task) => (
                                            <TaskCard
                                                key={task.id}
                                                task={task}
                                                onToggle={handleToggleTask}
                                                onDelete={handleDeleteTask}
                                            />
                                        ))
                                    ) : (
                                        <View style={styles.emptyState}>
                                            <MaterialIcons name="check-circle-outline" size={48} color="#CCC" />
                                            <Text style={styles.emptyText}>No tasks for {day}</Text>
                                        </View>
                                    )}
                                </ScrollView>
                            </View>
                        );
                    })}
                </ScrollView>

                {/* Input Section */}
                <View style={styles.inputContainer}>
                    <View style={styles.inputRow}>
                        <TextInput
                            style={styles.input}
                            placeholder="Add task, create goal, or ask anything..."
                            placeholderTextColor="#999"
                            value={input}
                            onChangeText={setInput}
                            multiline
                            maxLength={500}
                        />
                        <VoiceButton
                            onTranscription={handleVoiceTranscription}
                            onError={handleVoiceError}
                        />
                    </View>
                    <Button
                        title="Send"
                        onPress={() => handleSend(input)}
                        loading={loading}
                        disabled={!input.trim()}
                    />
                </View>
            </KeyboardAvoidingView >
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    dayHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        paddingTop: 60,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
        backgroundColor: '#FFFFFF',
    },
    navButton: {
        padding: 4,
    },
    dayInfo: {
        alignItems: 'center',
        minWidth: 140,
    },
    dayName: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
        fontFamily: 'MuseoModerno-Bold',
    },
    dateSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
        fontFamily: 'NunitoSans',
    },
    taskTypeSelector: {
        flexDirection: 'row',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        backgroundColor: '#F8F9FA',
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
    },
    taskTypeButton: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        marginHorizontal: 4,
        borderRadius: 20,
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#DDD',
    },
    taskTypeButtonActive: {
        backgroundColor: '#2D3436',
        borderColor: '#2D3436',
    },
    taskTypeText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        fontFamily: 'NunitoSans',
    },
    taskTypeTextActive: {
        color: '#FFF',
    },
    daysContainer: {
        flex: 1,
    },
    dayPage: {
        width: SCREEN_WIDTH,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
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
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#DDD',
        marginRight: 12,
        marginTop: 2,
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
        color: '#333',
        lineHeight: 22,
        fontWeight: '500',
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
        fontFamily: 'NunitoSans',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
        marginTop: 12,
        fontFamily: 'NunitoSans',
    },
    inputContainer: {
        backgroundColor: '#FFFFFF',
        padding: spacing.lg,
        borderTopWidth: 1,
        borderTopColor: '#E8E8E8',
        gap: spacing.md,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.sm,
    },
    input: {
        flex: 1,
        backgroundColor: '#F8F8F8',
        borderRadius: borderRadius.md,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        padding: spacing.md,
        fontSize: 16,
        color: colors.light.textPrimary,
        minHeight: 60,
        maxHeight: 100,
        fontFamily: 'NunitoSans',
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
});
