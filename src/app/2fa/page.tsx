"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function TwoFactorPage() {
  const [code, setCode] = useState("")
  const router = useRouter()

  const handleVerify = () => {
    // Hardcoded 2FA - specific code only
    if (code === "123456") {
      router.push("/dashboard")
    } else {
      alert("Invalid code. Use 123456")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Two-Factor Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-gray-600">
            Enter the 6-digit verification code
          </p>
          <div>
            <Input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="text-center text-2xl tracking-widest"
              maxLength={6}
            />
          </div>
          <Button onClick={handleVerify} className="w-full" disabled={code.length !== 6}>
            Verify
          </Button>
          <p className="text-sm text-gray-600 text-center">
            Enter <strong>123456</strong> to continue
          </p>
          <Button
            variant="outline"
            onClick={() => router.push("/login")}
            className="w-full"
          >
            Back to Login
          </Button>
        </CardContent>
      </Card>
    </div>
  )
} 