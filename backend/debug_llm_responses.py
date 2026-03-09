"""
Debug LLM Responses - See EXACTLY what Groq/OpenRouter returns
"""
import requests
import json
from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

groq_client = Groq(api_key=os.getenv('GROQ_API_KEY'))

def test_intent_classification():
    """Test intent classification with various inputs"""
    
    test_messages = [
        "need to complete my maths assignment today",
        "i should start cycling everyday",
        "want to build abs this month",
        "add task to play football on wednesday from 5-6"
    ]
    
    print("="*80)
    print("INTENT CLASSIFICATION - RAW LLM RESPONSES")
    print("="*80)
    
    for msg in test_messages:
        print(f"\n📝 Input: \"{msg}\"")
        print("-" * 80)
        
        classification_prompt = f"""Classify this natural language request for a task management app.

User said: "{msg}"

INTENT OPTIONS:
- "create" → User wants to ADD something (even if phrased casually like "need to", "should", "want to")
- "query" → User wants to VIEW something ("show me", "what are")
- "update" → User wants to CHANGE something
- "delete" → User wants to REMOVE something

ENTITY OPTIONS:
- "task" → Specific action/activity (one-time or recurring)
- "goal" → Long-term objective (weeks/months)
- "habit" → Daily routine to track

NATURAL LANGUAGE EXAMPLES:
✓ "need to complete my maths assignment today" → create + task
✓ "i should start cycling everyday" → create + task
✓ "want to build abs this month" → create + goal
✓ "remind me to drink water" → create + habit
✓ "what are my tasks" → query + task

Return ONLY JSON:
{{
  "intent": "create|query|update|delete",
  "entity_type": "task|goal|habit",
  "confidence": 0.0-1.0,
  "reasoning": "Why you chose this classification"
}}
"""
        
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": classification_prompt}],
            temperature=0.2,
            response_format={"type": "json_object"}
        )
        
        raw_response = response.choices[0].message.content
        print(f"🤖 RAW Groq Response:\n{raw_response}")
        
        try:
            parsed = json.loads(raw_response)
            print(f"\n✅ Parsed JSON:")
            print(f"   Intent: {parsed.get('intent')}")
            print(f"   Entity: {parsed.get('entity_type')}")
            print(f"   Confidence: {parsed.get('confidence')}")
            print(f"   Reasoning: {parsed.get('reasoning')}")
        except Exception as e:
            print(f"\n❌ JSON Parse Error: {e}")

def test_task_creation():
    """Test task creation prompts"""
    
    from datetime import datetime, timedelta
    
    today = datetime.now()
    tomorrow = today + timedelta(days=1)
    current_day = today.strftime("%A")
    
    test_messages = [
        "need to complete my maths assignment today",
        "i should start cycling everyday",
    ]
    
    print("\n\n" + "="*80)
    print("TASK CREATION - RAW LLM RESPONSES")
    print("="*80)
    
    for msg in test_messages:
        print(f"\n📝 Input: \"{msg}\"")
        print("-" * 80)
        
        prompt = f"""You are a smart task parser. Convert natural language to tasks.

CURRENT CONTEXT:
- Today is {today.strftime("%A, %B %d, %Y")}
- Current time: {today.strftime("%H:%M")}

User said: "{msg}"

RULES FOR SMART PARSING:
1. BE FLEXIBLE - understand natural language, not just rigid formats
2. Extract implied information:
   - "today" → day: "{current_day}"
   - "tomorrow" → day: "{tomorrow.strftime("%A")}"
   - "everyday"/"daily" → recurrence: "daily", day: null
   - "need to" / "should" / "want to" → create task
   - Time inference: "5-6" → time: "17:00", duration: 60
3. If no time specified → time: null
4. If no specific day mentioned and NOT recurring → day: "{current_day}" (assume today)

Examples demonstrating SMART parsing:
- "need to complete my maths assignment today" → 
  {{"title": "Complete maths assignment", "day": "{current_day}", "time": null, "recurrence": "once"}}
  
- "i should start cycling everyday" →
  {{"title": "Cycling", "day": null, "time": null, "recurrence": "daily"}}
  
- "play football on wednesday from 5-6" →
  {{"title": "Play football", "day": "Wednesday", "time": "17:00", "duration_minutes": 60, "recurrence": "once"}}

Return JSON:
{{
  "tasks": [
    {{
      "title": "Clean, actionable task title",
      "description": null,
      "day": "{current_day}|Monday|Tuesday|etc OR null for recurring",
      "time": "HH:MM" or null,
      "duration_minutes": number or null,
      "recurrence": "daily|weekly|weekdays|weekends|once"
    }}
  ],
  "confidence": 0.0-1.0,
  "confirmation_message": "Natural confirmation like: 'Added cycling everyday'"
}}

BE SMART - extract intent even from casual language!
"""
        
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            response_format={"type": "json_object"}
        )
        
        raw_response = response.choices[0].message.content
        print(f"🤖 RAW Groq Response:\n{raw_response}")
        
        try:
            parsed = json.loads(raw_response)
            print(f"\n✅ Parsed JSON:")
            print(json.dumps(parsed, indent=2))
            
            if 'tasks' in parsed:
                print(f"\n📋 Extracted Tasks:")
                for task in parsed['tasks']:
                    print(f"   - Title: {task.get('title')}")
                    print(f"     Day: {task.get('day')}")
                    print(f"     Time: {task.get('time')}")
                    print(f"     Recurrence: {task.get('recurrence')}")
        except Exception as e:
            print(f"\n❌ JSON Parse Error: {e}")

if __name__ == "__main__":
    test_intent_classification()
    test_task_creation()
