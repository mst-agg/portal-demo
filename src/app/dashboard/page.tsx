"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { User, Files, Settings, LogOut } from "lucide-react"

export default function DashboardPage() {
  const router = useRouter()

  const handleLogout = () => {
    router.push("/login")
  }

  const navigationItems = [
    {
      title: "Profile",
      description: "View and manage your profile",
      icon: <User className="h-8 w-8" />,
      onClick: () => alert("Profile functionality not implemented yet")
    },
    {
      title: "Files",
      description: "Browse and download files",
      icon: <Files className="h-8 w-8" />,
      onClick: () => router.push("/files")
    },
    {
      title: "Settings",
      description: "Configure your preferences",
      icon: <Settings className="h-8 w-8" />,
      onClick: () => alert("Settings functionality not implemented yet")
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">File Portal Dashboard</h1>
            <p className="text-gray-600">Welcome back! Choose an option below.</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {navigationItems.map((item, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-2 text-blue-600">
                  {item.icon}
                </div>
                <CardTitle className="text-xl">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-gray-600 mb-4">{item.description}</p>
                <Button onClick={item.onClick} className="w-full">
                  Open {item.title}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
} 