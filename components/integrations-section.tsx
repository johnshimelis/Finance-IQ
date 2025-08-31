import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function IntegrationsSection() {
  return (
    <section className="py-16 md:py-24 px-4 bg-white border-t border-gray-100">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="text-fathom-navy font-medium mb-4">Integrations</div>
            <h2 className="text-3xl md:text-4xl font-bold text-fathom-navy mb-6"> 
              Connect to your favorite accounting software
            </h2>
            <p className="text-foreground text-lg mb-8">
              FianaceIQ integrates directly with leading accounting platforms. Making it easy to get started, stay
              connected and get more out of your financial data.
            </p>

            <Button className="bg-fathom-teal hover:bg-fathom-teal/90 text-white border-none px-6 py-6 text-base">
              Start a free trial
            </Button>
          </div>

          <div className="space-y-4">
            {/* Google Sheets */}
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center">
                <div className="w-10 h-10 mr-4 flex-shrink-0">
                  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="40" height="40" rx="4" fill="#E8F5E9" />
                    <path
                      d="M28 10H12C10.9 10 10 10.9 10 12V28C10 29.1 10.9 30 12 30H28C29.1 30 30 29.1 30 28V12C30 10.9 29.1 10 28 10ZM12 28V12H28V28H12Z"
                      fill="#34A853"
                    />
                    <path d="M16 16H24V18H16V16Z" fill="#34A853" />
                    <path d="M16 20H24V22H16V20Z" fill="#34A853" />
                    <path d="M16 24H20V26H16V24Z" fill="#34A853" />
                  </svg>
                </div>
                <div className="text-xl font-medium text-foreground">Google Sheets</div>
              </CardContent>
            </Card>

            {/* QuickBooks Desktop */}
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center">
                <div className="w-10 h-10 mr-4 flex-shrink-0">
                  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="40" height="40" rx="20" fill="#E3F2FD" />
                    <path
                      d="M20 10C14.48 10 10 14.48 10 20C10 25.52 14.48 30 20 30C25.52 30 30 25.52 30 20C30 14.48 25.52 10 20 10ZM20 28C15.59 28 12 24.41 12 20C12 15.59 15.59 12 20 12C24.41 12 28 15.59 28 20C28 24.41 24.41 28 20 28Z"
                      fill="#2CA01C"
                    />
                    <path d="M21 15H19V21H25V19H21V15Z" fill="#2CA01C" />
                  </svg>
                </div>
                <div className="text-xl font-medium text-foreground">QuickBooks Desktop</div>
              </CardContent>
            </Card>

            {/* MYOB */}
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center">
                <div className="w-10 h-10 mr-4 flex-shrink-0">
                  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="40" height="40" rx="4" fill="#F3E5F5" />
                    <path d="M10 15L15 10H25L30 15V25L25 30H15L10 25V15Z" fill="#9C27B0" fillOpacity="0.2" />
                    <path
                      d="M15 18L20 23L25 18M15 23L17.5 20.5M22.5 20.5L25 23"
                      stroke="#9C27B0"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="text-xl font-medium text-foreground">MYOB</div>
              </CardContent>
            </Card>

            {/* Sage */}
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center">
                <div className="w-10 h-10 mr-4 flex-shrink-0">
                  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="40" height="40" rx="4" fill="#E8F5E9" />
                    <path
                      d="M30 20C30 25.5228 25.5228 30 20 30C14.4772 30 10 25.5228 10 20C10 14.4772 14.4772 10 20 10C25.5228 10 30 14.4772 30 20Z"
                      fill="#4CAF50"
                      fillOpacity="0.2"
                    />
                    <path
                      d="M16 20H24M20 16V24"
                      stroke="#4CAF50"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="text-xl font-medium text-foreground">Sage</div>
              </CardContent>
            </Card>

            {/* QuickBooks Online */}
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center">
                <div className="w-10 h-10 mr-4 flex-shrink-0">
                  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="20" cy="20" r="20" fill="#E3F2FD" />
                    <path
                      d="M20 10C14.48 10 10 14.48 10 20C10 25.52 14.48 30 20 30C25.52 30 30 25.52 30 20C30 14.48 25.52 10 20 10ZM20 28C15.59 28 12 24.41 12 20C12 15.59 15.59 12 20 12C24.41 12 28 15.59 28 20C28 24.41 24.41 28 20 28Z"
                      fill="#2CA01C"
                    />
                    <path d="M21 15H19V21H25V19H21V15Z" fill="#2CA01C" />
                  </svg>
                </div>
                <div className="text-xl font-medium text-foreground">Quickbooks Online</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
