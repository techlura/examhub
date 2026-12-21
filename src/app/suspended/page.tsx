import Link from "next/link";
import { Ban } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-3 flex justify-center text-left">
            <BrandLogo size="lg" />
          </div>
          <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Ban className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2">Account Temporarily Suspended</CardTitle>
          <CardDescription>
            Your TECHLURA ExamHub account has been suspended by an administrator. Please contact
            TECHLURA support for assistance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/#contact">Contact Support</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
