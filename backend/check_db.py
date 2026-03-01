"""Check what's in the database for demo_user"""
from app.database.supabase_client import supabase

# Get all tasks for demo_user
result = supabase.table('tasks').select('*').eq('user_id', 'demo_user').execute()

print(f"Total tasks for demo_user: {len(result.data)}\n")

if len(result.data) == 0:
    print("NO TASKS FOUND IN DATABASE!")
    print("This means tasks are being created but not saved, OR user_id mismatch.\n")
else:
    for task in result.data:
        print(f"- {task['title']}")
        print(f"  ID: {task['id']}")
        print(f"  Day: {task.get('day')}")
        print(f"  Time: {task.get('time')}")
        print(f"  Recurrence: {task.get('recurrence')}")
        print(f"  Completed: {task.get('completed')}")
        print()
