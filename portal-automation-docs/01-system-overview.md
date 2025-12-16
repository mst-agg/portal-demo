# Portal Automation System - System Overview

## 🎯 Project Goal
Build an AI-powered portal automation system that can reliably download files from various client portals without breaking when portal UIs change.

## 🏗️ Core Architecture

### **Frontend Application**
- **User Management**: Multi-tenant system where each user manages their own portals
- **Portal Configuration**: Visual interface to set up portal instructions and download criteria
- **Credential Management**: Secure storage and management of portal login credentials
- **Job Monitoring**: Real-time tracking of automation tasks and download status
- **File Management**: Downloaded files organization and access

### **Backend Engine**
- **Automation Controller**: Orchestrates portal automation tasks
- **AI Vision Service**: Local LLM that analyzes screenshots and generates actions
- **Browser Controller**: Playwright-based browser automation
- **Credential Vault**: Encrypted storage for sensitive portal credentials
- **File Storage**: Secure storage and organization of downloaded files

### **Communication Flow**
```
User Request → Backend Controller → Browser + AI Loop → File Download → User Notification
```

## 🔧 Key Components

### **1. AI Vision Engine**
- **Local Model**: Runs on-premise for security (Qwen2-VL or similar)
- **Screenshot Analysis**: Interprets portal UI states and elements
- **Action Generation**: Provides specific commands to Playwright
- **Error Recognition**: Detects loading states, errors, and completion

### **2. Portal Configuration System**
- **Template Library**: Pre-built configurations for common portal types
- **Custom Instructions**: User-defined step-by-step automation flows
- **Download Rules**: Flexible criteria for file selection
- **Error Handling**: Portal-specific quirks and recovery strategies

### **3. Security & Compliance**
- **Local Processing**: All AI processing happens on-premise
- **Encrypted Storage**: Portal credentials and sensitive data encrypted
- **Audit Logging**: Complete trail of all automation activities
- **User Isolation**: Multi-tenant architecture with data separation

## 🚀 Benefits Over Traditional Approaches

| Traditional Selenium | Our AI System |
|---------------------|---------------|
| Breaks with UI changes | Adapts visually to changes |
| Requires technical setup | User-friendly configuration |
| One script per portal | Reusable AI framework |
| Manual maintenance | Self-adapting intelligence |
| Brittle selectors | Visual element recognition |

## 📊 Success Metrics
- **Reliability**: >95% success rate across all portals
- **Adaptability**: Automatically handles minor UI changes
- **Speed**: 10x faster than manual file downloads
- **Maintenance**: 80% reduction in script maintenance time
- **Security**: Zero credential exposure or data breaches 