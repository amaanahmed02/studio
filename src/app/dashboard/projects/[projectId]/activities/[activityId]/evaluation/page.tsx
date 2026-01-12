
"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Activity } from '@/types';
import { evaluationLevels, bloomsLevels } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Circle, FileDown, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createClient } from '@/lib/supabase/client';

export default function ManageRubricPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const activityId = params.activityId as string;
  const { role } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();

  const [activity, setActivity] = useState<Activity | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (role && role !== 'Admin' && role !== 'Faculty') {
      router.replace(`/dashboard/projects/${projectId}`);
    }
  }, [role, router, projectId]);
  
  useEffect(() => {
    const fetchActivityData = async () => {
        if (!activityId || !projectId) return;
        setLoading(true);
        const { data: activityData, error: activityError } = await supabase.from('activities').select('*').eq('id', activityId).single();
        const { data: projectData, error: projectError } = await supabase.from('projects').select('title').eq('id', projectId).single();

        if (activityError || projectError) {
            toast({title: "Error", description: "Could not fetch activity or project data.", variant: "destructive"});
        } else {
            setActivity(activityData as Activity);
            setProjectTitle(projectData.title);
        }
        setLoading(false);
    };
    fetchActivityData();
  }, [projectId, activityId, supabase, toast]);

  const handleExportPdf = () => {
    if (!activity) {
      toast({
        title: 'Error',
        description: 'Could not export rubric because activity data is not available.',
        variant: 'destructive',
      });
      return;
    }

    const doc = new jsPDF({ orientation: 'landscape' });
    
    doc.setFontSize(18);
    doc.text(`Rubric for: ${activity.name}`, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Project: ${projectTitle}`, 14, 30);
    
    const head = [
      [
        { content: 'Sl.No.', styles: { halign: 'center' } },
        'Criteria',
        'Bloom\'s Level',
        { content: 'Weightage', styles: { halign: 'center' } },
        ...evaluationLevels.map(l => l.name)
      ]
    ];
    
    const body = activity.criteria.map((criterion, index) => {
      const bloom = bloomsLevels.find(b => b.name === criterion.bloomsLevel);
      return [
        { content: index + 1, styles: { halign: 'center' } },
        `${criterion.text}\n\n${(criterion.subText || '').replace(/- /g, '• ')}`,
        bloom ? `${bloom.name}\n(${bloom.description})` : '',
        { content: `${criterion.weightage}%`, styles: { halign: 'center' } },
        ...evaluationLevels.map(level => criterion.levelDescriptions[level.id] || ''),
      ];
    });

    autoTable(doc, {
      head: head,
      body: body,
      startY: 40,
      styles: {
        fontSize: 8,
        cellPadding: 2,
        valign: 'top',
      },
      headStyles: {
        fillColor: [41, 128, 185], // A shade of blue
        textColor: 255,
        fontStyle: 'bold',
      },
       columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 50 },
        2: { cellWidth: 35 },
        3: { cellWidth: 20 },
      },
      didDrawPage: (data) => {
        // Footer
        doc.setFontSize(10);
        doc.setTextColor(150);
        const pageCount = doc.getNumberOfPages();
        doc.text(`Page ${data.pageNumber} of ${pageCount}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
      }
    });

    doc.save(`Rubric_${activity.name.replace(/\s+/g, '_')}.pdf`);

    toast({
      title: 'PDF Exported',
      description: 'The rubric has been successfully downloaded.',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-3">Loading rubric...</p>
      </div>
    );
  }

  if (!activity) {
    return <div className="p-4 text-center">Activity not found or loading...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline text-primary">Evaluation Rubric: {activity.name}</CardTitle>
          <CardDescription>For project: {projectTitle}. This is the standardized rubric for the activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <Table className="min-w-[1200px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px] align-middle text-center">Sl.No.</TableHead>
                  <TableHead className="sticky left-0 bg-card min-w-[300px] align-middle border-l z-10">Criteria</TableHead>
                  <TableHead className="w-[250px] align-middle border-l">Bloom's Level</TableHead>
                  <TableHead className="w-[100px] text-center align-middle border-l">Weightage</TableHead>
                  {evaluationLevels.map(level => (
                    <TableHead key={level.id} className="min-w-[250px] border-l p-3 align-top">
                      <p className="font-bold text-foreground">{level.name}</p>
                      <p className="font-normal text-xs text-muted-foreground mt-1">{level.description}</p>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.criteria.length > 0 ? (
                  activity.criteria.map((criterion, index) => {
                    const bloom = bloomsLevels.find(b => b.name === criterion.bloomsLevel);
                    return (
                      <TableRow key={criterion.id}>
                        <TableCell className="align-middle text-center">{index + 1}</TableCell>
                        <TableCell className="sticky left-0 bg-card font-medium align-top border-l p-3">
                          <p className="font-semibold text-primary">{criterion.text}</p>
                          {criterion.subText && (
                              <ul className="mt-2 space-y-1.5">
                                {criterion.subText.split('\n').filter(line => line.trim() !== '').map((line, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <Circle className="h-2 w-2 mt-[5px] flex-shrink-0 fill-current text-muted-foreground" />
                                        <span className="text-xs text-muted-foreground">{line.replace(/^-/, '').trim()}</span>
                                    </li>
                                ))}
                              </ul>
                          )}
                        </TableCell>
                        <TableCell className="align-top border-l p-3">
                           {bloom && (
                              <div>
                                  <Badge variant="secondary" className="whitespace-nowrap mb-1">
                                      {bloom.name}
                                  </Badge>
                                  <p className="text-xs text-muted-foreground">{bloom.description}</p>
                              </div>
                           )}
                        </TableCell>
                        <TableCell className="text-center align-middle border-l">{criterion.weightage}%</TableCell>
                         {evaluationLevels.map(level => (
                          <TableCell key={level.id} className="border-l align-top text-xs p-3">
                             {criterion.levelDescriptions[level.id] || ''}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4 + evaluationLevels.length} className="text-center h-24">
                      No criteria have been defined for this activity yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-6">
          <Button onClick={handleExportPdf}>
            <FileDown className="mr-2 h-4 w-4" />
            Export as PDF
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
