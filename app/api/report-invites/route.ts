// app/api/report-invites/route.ts
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

export const runtime = "nodejs"; // ensure Node runtime (Nodemailer won't run on edge)
export const revalidate = 0;

const InviteeSchema = z.object({
  email: z.string().email(),
  role: z.enum(["viewer", "editor", "owner"]),
});

const PayloadSchema = z.object({
  shareMode: z.enum(["restricted", "public"]),
  reportTitle: z.string().optional(),
  reportUrl: z.string().url(),          // current report URL
  invitedUsers: z.array(InviteeSchema), // can be empty if shareMode is 'public'
  inviterName: z.string().optional(),   // optional, for the email body
  inviterEmail: z.string().email().optional(),
});

function inviteHtml({
  reportTitle,
  reportUrl,
  role,
  inviterName,
}: {
  reportTitle?: string;
  reportUrl: string;
  role: "viewer" | "editor" | "owner";
  inviterName?: string;
}) {
  const safeTitle = reportTitle || "Financial Report";
  const by = inviterName ? ` by ${inviterName}` : "";
  const roleText = role === "viewer" ? "view" : role === "editor" ? "edit" : "own";
  
  return `
  <div style="font-family:Arial, sans-serif;max-width:640px;margin:0 auto;padding:24px;border:1px solid #eee;border-radius:12px;background:#fff;">
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="margin:0;color:#4338ca;font-size:24px;">FinanceIQ</h1>
    </div>
    
    <h2 style="margin:0 0 16px 0;color:#111;font-size:20px;">You've been invited to ${roleText} a financial report${by}</h2>
    
    <div style="background:#f8fafc;padding:16px;border-radius:8px;margin:16px 0;">
      <p style="margin:0;color:#444;font-weight:600;">${safeTitle}</p>
      <p style="margin:8px 0 0 0;color:#666;font-size:14px;">Role: <span style="text-transform:capitalize;font-weight:600;color:#4338ca;">${role}</span></p>
    </div>
    
    <div style="text-align:center;margin:24px 0;">
      <a href="${reportUrl}" style="display:inline-block;padding:14px 24px;border-radius:8px;background:#4338ca;color:#fff;text-decoration:none;font-weight:600;font-size:16px;">
        Open Report
      </a>
    </div>
    
    <div style="border-top:1px solid #eee;padding-top:16px;margin-top:24px;">
      <p style="color:#666;margin:0 0 8px 0;font-size:14px;">If the button doesn't work, copy and paste this link into your browser:</p>
      <p style="color:#555;font-size:13px;word-break:break-all;background:#f8fafc;padding:8px;border-radius:4px;margin:0;">${reportUrl}</p>
    </div>
    
    <div style="text-align:center;margin-top:24px;color:#888;font-size:12px;">
      <p>This invite was sent from FinanceIQ</p>
    </div>
  </div>`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log('[API /api/report-invites][POST] Received payload:', { 
      shareMode: body.shareMode, 
      invitedUsersCount: body.invitedUsers?.length || 0,
      reportTitle: body.reportTitle 
    });

    const data = PayloadSchema.parse(body);

    // Create email transporter using the working credentials (same as your contact form)
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'fitsumabyu914@gmail.com',
        pass: 'fphe fdli kxnk noni', // App password - same as working contact form
      },
      // Add connection timeout settings to prevent ETIMEDOUT
      connectionTimeout: 30000, // 30 seconds
      greetingTimeout: 30000,   // 30 seconds
      socketTimeout: 30000,     // 30 seconds
      // Add TLS options for better compatibility
      tls: {
        rejectUnauthorized: false
      },
      // Add debug logging
      debug: true,
      logger: true
    });

    // Log connection attempt
    console.log('[API /api/report-invites][POST] Attempting SMTP connection to smtp.gmail.com:587...');
    
    // Verify SMTP connection with timeout
    try {
      console.log('[API /api/report-invites][POST] Verifying SMTP connection...');
      await Promise.race([
        transporter.verify(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('SMTP verification timeout')), 30000)
        )
      ]);
      console.log('[API /api/report-invites][POST] SMTP connection verified successfully');
    } catch (verifyError) {
      console.error('[API /api/report-invites][POST] SMTP connection failed:', verifyError);
      
      // Try alternative approach - direct connection test
      try {
        console.log('[API /api/report-invites][POST] Trying alternative connection method...');
        const testTransporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 465,
          secure: true, // Try SSL instead of TLS
          auth: {
            user: 'fitsumabyu914@gmail.com',
            pass: 'fphe fdli kxnk noni',
          },
          connectionTimeout: 30000,
          greetingTimeout: 30000,
          socketTimeout: 30000,
        });
        
        await testTransporter.verify();
        console.log('[API /api/report-invites][POST] Alternative connection successful, using SSL');
        
        // Replace the transporter with the working one
        Object.assign(transporter, testTransporter);
      } catch (altError) {
        console.error('[API /api/report-invites][POST] Alternative connection also failed:', altError);
        return NextResponse.json(
          { 
            success: false, 
            message: "Email service connection failed. Please try again later." 
          },
          { status: 500 }
        );
      }
    }

    // Handle public mode - no emails to send
    if (data.shareMode === 'public') {
      console.log('[API /api/report-invites][POST] Public mode - no emails to send');
      return NextResponse.json({
        success: true,
        message: "Report is now publicly accessible",
        sent: 0,
        failed: [],
      });
    }

    // Send invites to invited users
    if (!data.invitedUsers || data.invitedUsers.length === 0) {
      console.log('[API /api/report-invites][POST] No invited users to send emails to');
      return NextResponse.json({
        success: true,
        message: "No invites to send",
        sent: 0,
        failed: [],
      });
    }

    console.log('[API /api/report-invites][POST] Sending invites to:', data.invitedUsers.map(u => u.email));

    // Send all emails in parallel with retry logic (same pattern as your working contact form)
    const sendEmailWithRetry = async (user: any, retries = 2) => {
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          console.log(`[API /api/report-invites][POST] Sending email to ${user.email} (attempt ${attempt}/${retries})`);
          
          const result = await transporter.sendMail({
            from: `"FinanceIQ" <fitsumabyu914@gmail.com>`,
            to: user.email,
            subject: `You've been invited to ${data.reportTitle || "a financial report"} (${user.role})`,
            html: inviteHtml({
              reportTitle: data.reportTitle,
              reportUrl: data.reportUrl,
              role: user.role,
              inviterName: data.inviterName,
            }),
          });
          
          console.log(`[API /api/report-invites][POST] Email sent successfully to ${user.email}`);
          return result;
        } catch (error: any) {
          console.error(`[API /api/report-invites][POST] Email attempt ${attempt} failed for ${user.email}:`, error.message);
          
          if (attempt === retries) {
            throw error; // Re-throw on final attempt
          }
          
          // Wait before retry (exponential backoff)
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
          console.log(`[API /api/report-invites][POST] Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    };

    const sendJobs = data.invitedUsers.map((user) => sendEmailWithRetry(user));

    // Use Promise.allSettled for better error handling (same as your contact form)
    const results = await Promise.allSettled(sendJobs);

    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => r.status === "rejected")
      .map(({ i }) => ({
        email: data.invitedUsers[i]?.email,
        error: (results[i] as PromiseRejectedResult).reason?.message || 'Unknown error'
      }))
      .filter(Boolean);

    // Log results
    console.log('[API /api/report-invites][POST] Email results:', { sent, failed: failed.length });

    if (failed.length > 0) {
      console.error('[API /api/report-invites][POST] Failed emails:', failed);
    }

    return NextResponse.json({
      success: true,
      message: `Invites sent: ${sent}${failed.length ? `, failed: ${failed.length}` : ""}`,
      sent,
      failed,
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      console.error('[API /api/report-invites][POST] Validation error:', err.errors);
      return NextResponse.json(
        { 
          success: false, 
          message: "Invalid request data", 
          errors: err.errors 
        },
        { status: 400 }
      );
    }
    
    console.error('[API /api/report-invites][POST] Unexpected error:', err);
    return NextResponse.json(
      { 
        success: false, 
        message: "Failed to send invites. Please try again." 
      },
      { status: 500 }
    );
  }
}
